import type { RangeBand } from '../../contract';
import { alive, hasPerk, spinCost } from '../../rules/body';
import { RANGE_BANDS } from '../../rules/range';
import { cardId, type Card } from './cards';
import type { Rethought } from './decisionLog';
import { substitutionsReady } from './footwork';
import { adaptsAfter } from './judgement';
import { defenceOptions, reactionAt } from './readiness';
import { rounded, type Valued } from './whyShape';
import { defenceKind as kindOf, readOf } from './reads';
import type { Fared } from './readShape';
import type { AttackStyle, DefenceKind, PlanFighter, Reactions, Reads } from './state';

/**
 * Between rounds, once they've seen enough of what is thrown at them (more for a duller mind,
 * `judgement.ts`), a fighter keeps the defence that best meets it. Each defence is reckoned two
 * ways and the two blended: by the table of how well it meets each style of attack seen (the
 * rules in `react.ts`), and by how it has fared where it was kept (`noteFared`: the share of each
 * attack's harm it stopped, one measure for every kind). The table is calibrated by the records
 * the fighter has (a table that promised more than the defences tried delivered promises that
 * much less of every defence, tried or not), so an untried defence isn't favoured for being
 * untried; a record grows louder the more it holds (`RECORD_WEIGHT`), and a defence is changed
 * only for one clearly better (`CHANGE_MARGIN`). So a Palm Rotation that
 * turned everything aside is kept, and a Guard that is broken every time is let go. A spin is
 * worth only as much as chakra keeps paying for it. A fighter who thinks ahead plays its
 * defences, and what it holds foes off with, out instead (`ReadinessLook`).
 */

/** How well each defence meets each style of attack, by the rules in `react.ts`. */
const MEETS: Readonly<Record<DefenceKind, Readonly<Record<AttackStyle, number>>>> = {
  // A guard blunts anything once, but a break smashes it and a flurry gets past after one blow.
  guard: { blow: 1, sure: 1, illusion: 1, jutsu: 0.8, break: 0, flurry: 0.3 },
  // Nothing slips an illusion, and a sure technique is hard to slip.
  dodge: { blow: 0.8, sure: 0.2, illusion: 0, jutsu: 0.8, break: 1, flurry: 1 },
  // A counter answers only hand-to-hand; a Guard still meets plain blows better (the bench says).
  counter: { blow: 0.9, flurry: 0.6, sure: 0, illusion: 0, jutsu: 0, break: 0 },
  // A substitution escapes one hit a round, never an illusion.
  swap: { blow: 0.7, sure: 0.7, break: 0.7, jutsu: 0.7, flurry: 0.4, illusion: 0 },
  // A spin turns aside every hit and hold it meets, a flurry's every blow too, for chakra each
  // time (`footwork.ts`); never an illusion.
  spin: { blow: 0.95, sure: 0.95, break: 0.95, jutsu: 0.95, flurry: 0.95, illusion: 0 },
};

/**
 * Attacks met that count for as much as the table: a defence with this many on its record is
 * reckoned half by what it did and half by the table, and more by what it did after that. The
 * table's calibration is shrunk towards none by as many.
 */
const RECORD_WEIGHT = 4;
/** How much better than the defence kept another must reckon before it is kept instead. */
const CHANGE_MARGIN = 0.1;
/** A spin is reckoned on chakra for this many turnings; with less, it is worth that share. */
const SPIN_TURNINGS = 3;

type Seen = Partial<Record<AttackStyle, number>>;

/** Every attack the fighter's opponents have been seen to throw, by style. */
function seenAttacks(fighters: readonly PlanFighter[], self: PlanFighter, reads: Reads): Seen {
  const totals: Seen = {};
  for (const f of fighters) {
    if (f.side === self.side || !alive(f)) continue;
    for (const [style, n] of Object.entries(readOf(reads, f.id).attacks)) {
      const key = style as AttackStyle; // Object.entries widens the keys it was given.
      totals[key] = (totals[key] ?? 0) + n;
    }
  }
  return totals;
}

/** The table's reckoning: how well a defence meets the attacks seen, as a share of them. */
function byTable(kind: DefenceKind, attacks: Seen, total: number): number {
  const met = Object.entries(attacks).reduce(
    (sum, [style, n]) => sum + MEETS[kind][style as AttackStyle] * n, // As above.
    0,
  );
  return met / Math.max(1, total);
}

const NONE: Fared = { met: 0, stopped: 0 };

/**
 * How far the records at a distance bear the table out: what the defences tried stopped, over
 * what the table said they would, shrunk towards 1 while there is little on record.
 */
function calibration(book: Partial<Record<DefenceKind, Fared>>, table: (k: DefenceKind) => number) {
  const tried = Object.entries(book) as [DefenceKind, Fared][]; // the keys it was written with
  const did = tried.reduce((sum, [, f]) => sum + f.stopped, 0);
  const said = tried.reduce((sum, [kind, f]) => sum + f.met * table(kind), 0);
  return (RECORD_WEIGHT + did) / (RECORD_WEIGHT + said);
}

/** What a spin is worth on the chakra left: all of it while it pays for a few turnings. */
function affordable(self: PlanFighter, card: Card): number {
  if (card.kind !== 'jutsu') return 1;
  const cost = spinCost(self, card.technique);
  return Math.min(1, self.chakra / Math.max(1, cost * SPIN_TURNINGS));
}

interface Mix {
  readonly attacks: Seen;
  readonly total: number;
  readonly reads: Reads;
}

/** What a fighter's records at a distance say, and the table calibrated by them. */
interface Weighing {
  readonly book: Partial<Record<DefenceKind, Fared>>;
  readonly table: (kind: DefenceKind) => number;
  readonly scale: number;
}

function weighingAt(self: PlanFighter, band: RangeBand, mix: Mix): Weighing {
  const book = readOf(mix.reads, self.id).fared?.[band] ?? {};
  const table = (kind: DefenceKind) => byTable(kind, mix.attacks, mix.total);
  return { book, table, scale: calibration(book, table) };
}

/** A defence card's reckoning here: the calibrated table and its record blended. */
function reckoned(self: PlanFighter, card: Card, w: Weighing): number {
  const kind = kindOf(card);
  if (!kind) return 0;
  const prior = Math.min(1, w.table(kind) * w.scale);
  const { met, stopped } = w.book[kind] ?? NONE;
  const blended = (prior * RECORD_WEIGHT + stopped) / (RECORD_WEIGHT + met);
  return kind === 'spin' ? blended * affordable(self, card) : blended;
}

/** The defence a fighter keeps at one distance, and how each it could keep was reckoned. */
export interface DefencePick {
  readonly band: RangeBand;
  readonly id: string | null;
  readonly scores: readonly Valued[];
}

/** One thing a fighter could keep ready, and how it scored; `null` keeps nothing. */
export interface Scored {
  readonly id: string | null;
  readonly v: number;
}

/** How a pick weighs a change: by how much one must win, and what beats keeping none. */
interface Keeping {
  readonly kept: string | null;
  readonly margin: number;
  /** When what is kept isn't among the scores, what one must score above (the table's 0: one that meets something). */
  readonly bare?: number;
}

/** How the log names keeping nothing (as a decision's `card` does). */
const NOTHING = 'none';

/**
 * The best of the scores, the one kept unless another beats it by more than `margin`; the
 * scores rounded for the log.
 */
export function bestKeeping(
  band: RangeBand,
  scores: readonly Scored[],
  { kept, margin, bare = 0 }: Keeping,
): DefencePick {
  const held = scores.find((s) => s.id === kept);
  const keptScore = held ? held.v + margin : bare;
  const best = scores.reduce<Scored | null>(
    (top, s) => (s.v > (top?.v ?? keptScore) ? s : top),
    null,
  );
  const logged = scores.map((s) => ({ card: s.id ?? NOTHING, v: rounded(s.v) }));
  return { band, id: best ? best.id : kept, scores: logged };
}

/** The defence that best meets what has been thrown; the one kept, unless another is better. */
function bestAt(self: PlanFighter, band: RangeBand, mix: Mix): DefencePick {
  const kept = reactionAt(self, band);
  const weighing = weighingAt(self, band, mix);
  const scores = defenceOptions(self, band).map((card): Scored => ({
    id: cardId(card),
    v: reckoned(self, card, weighing),
  }));
  // A change must be clearly better: the reckoning is noisy, and a change gives foes a new read.
  return bestKeeping(band, scores, { kept: kept ? cardId(kept) : null, margin: CHANGE_MARGIN });
}

/** What a fighter keeps ready at each distance, as a look chose it: defences and hold-offs. */
export interface Readied {
  readonly defences: readonly DefencePick[];
  readonly holdOffs: readonly DefencePick[];
}

/**
 * A thinking fighter's own look at what it keeps ready, every distance played out in the engine
 * (`mind/planner/between.ts`), from the fight as the new round opens. The engine hands it in, so
 * this module never reaches the planner.
 */
export type ReadinessLook = (self: PlanFighter) => Readied;

/** A fighter's defences rethought, and what changed (for the decision log). */
interface Rethink {
  readonly fighter: PlanFighter;
  readonly changes: readonly Rethought[];
}

/** Each pick that differs from what was kept, as the log notes it. */
function changed(
  self: PlanFighter,
  picks: readonly DefencePick[],
  { k, was }: { k: 'defence' | 'holdOff'; was: (band: RangeBand) => string | null },
): Rethought[] {
  return picks.flatMap(({ band, id, scores }): Rethought[] => {
    const from = was(band);
    if (from === id) return [];
    return [{ fighterId: self.id, to: id, reason: { k, band, from, scores } }];
  });
}

/** What is picked at each distance; with no pick there, what was kept. */
function pickedOr(
  picks: readonly DefencePick[],
  was: (band: RangeBand) => string | null,
): Record<RangeBand, string | null> {
  const at = (band: RangeBand) => {
    const pick = picks.find((p) => p.band === band);
    return pick ? pick.id : was(band);
  };
  return { close: at('close'), mid: at('mid'), far: at('far') };
}

/** The defences and hold-offs picked, kept, and each change noted. */
function keeping(self: PlanFighter, { defences, holdOffs }: Readied): Rethink {
  const defence = (band: RangeBand) => {
    const was = reactionAt(self, band);
    return was ? cardId(was) : null;
  };
  const holdOff = (band: RangeBand) => self.holdOff?.[band] ?? null;
  const reactions: Reactions = pickedOr(defences, () => null);
  const changes = [
    ...changed(self, defences, { k: 'defence', was: defence }),
    ...changed(self, holdOffs, { k: 'holdOff', was: holdOff }),
  ];
  const held = holdOffs.length > 0 ? { holdOff: pickedOr(holdOffs, holdOff) } : {};
  return { fighter: { ...self, reactions, ...held }, changes };
}

/** The fighter keeping what a look chose. */
export function withReadied(self: PlanFighter, readied: Readied): PlanFighter {
  return keeping(self, readied).fighter;
}

function rethink(self: PlanFighter, fighters: readonly PlanFighter[], reads: Reads): Rethink {
  const attacks = seenAttacks(fighters, self, reads);
  const total = Object.values(attacks).reduce((sum, n) => sum + n, 0);
  if (total < adaptsAfter(self)) return { fighter: self, changes: [] };
  const mix = { attacks, total, reads };
  return keeping(self, {
    defences: RANGE_BANDS.map((band) => bestAt(self, band, mix)),
    holdOffs: [],
  });
}

/** Everyone after the round's end: substitutions ready again and defences rethought. */
export interface BetweenRounds {
  readonly fighters: PlanFighter[];
  readonly changes: readonly Rethought[];
}

interface HowRethought {
  /** In a fight that is only watched, both sides rethink: no one is planning for yours. */
  readonly bothSides?: boolean;
  /** How a fighter who thinks ahead looks at what it keeps ready; without it, they reckon as anyone. */
  readonly look?: ReadinessLook | undefined;
}

/**
 * Between rounds: substitutions are ready again, and foes rethink their defences. A fighter who
 * thinks ahead plays each out, and its hold-offs too (`look`); anyone else reckons from what was thrown (`rethink`).
 */
export function betweenRounds(
  fighters: readonly PlanFighter[],
  reads: Reads | undefined,
  { bothSides = false, look }: HowRethought = {},
): BetweenRounds {
  const ready = substitutionsReady(fighters);
  if (!reads) return { fighters: ready, changes: [] };
  // Foresight reads what comes at it as a foe does, on either side.
  const rethinks = (f: PlanFighter) =>
    alive(f) && (bothSides || f.side === 'enemy' || hasPerk(f, 'foresight'));
  const thought = (f: PlanFighter): Rethink =>
    look && f.thinks ? keeping(f, look(f)) : rethink(f, ready, reads);
  const done = ready.map((f) => (rethinks(f) ? thought(f) : { fighter: f, changes: [] }));
  return {
    fighters: done.map((d) => d.fighter),
    changes: done.flatMap((d) => d.changes),
  };
}
