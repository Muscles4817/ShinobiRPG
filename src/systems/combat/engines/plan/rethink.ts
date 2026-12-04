import type { RangeBand } from '../../contract';
import { alive, hasPerk, spinCost } from '../../rules/body';
import { RANGE_BANDS } from '../../rules/range';
import { cardId, type Card } from './cards';
import type { Rethought } from './decisionLog';
import { substitutionsReady } from './footwork';
import { adaptsAfter } from './judgement';
import { reactionAt, reactionChoices } from './readiness';
import { rounded, type Valued } from './whyShape';
import { defenceKind as kindOf, readOf } from './reads';
import type { Fared } from './readShape';
import type { AttackStyle, DefenceKind, PlanFighter, Reactions, Reads } from './state';

/**
 * Between rounds, once they've seen enough of what is thrown at them (more for a duller mind,
 * `judgement.ts`), a fighter keeps the defence that best meets it. Each defence is reckoned two
 * ways and the two blended: by the table of how well it meets each style of attack seen (the
 * rules in `react.ts`), and by how it has fared where it was kept (`noteFared`: turned aside,
 * slipped, or landed). The table speaks for a defence untried; a record grows louder the more it
 * holds (`RECORD_WEIGHT`), so a Palm Rotation that turned everything aside is kept, and a Guard
 * that is broken every time is let go. A spin is worth only as much as chakra keeps paying for it.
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
 * Outcomes that count for as much as the table: a defence with this many on its record is
 * reckoned half by what it did and half by the table, and more by what it did after that.
 */
const RECORD_WEIGHT = 4;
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

/** How a defence has fared where it was kept: the share it held, out of how many. */
function record(fared: Fared | undefined): { readonly held: number; readonly of: number } {
  const held = (fared?.turned ?? 0) + (fared?.slipped ?? 0);
  return { held, of: held + (fared?.landed ?? 0) };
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

/** A defence card's reckoning here: the table and its record blended, a spin by its chakra. */
function reckoned(self: PlanFighter, card: Card, band: RangeBand, mix: Mix): number {
  const kind = kindOf(card);
  if (!kind) return 0;
  const table = byTable(kind, mix.attacks, mix.total);
  const { held, of } = record(readOf(mix.reads, self.id).fared?.[band]?.[kind]);
  const blended = (table * RECORD_WEIGHT + held) / (RECORD_WEIGHT + of);
  return kind === 'spin' ? blended * affordable(self, card) : blended;
}

interface Chosen {
  readonly id: string | null;
  readonly scores: readonly Valued[];
}

/** The defence that best meets what has been thrown; the one kept, unless another is better. */
function bestAt(self: PlanFighter, band: RangeBand, mix: Mix): Chosen {
  const kept = reactionAt(self, band);
  const keptId = kept ? cardId(kept) : null;
  const options = [...(kept ? [kept] : []), ...reactionChoices(self, band)];
  const seen = new Set<string>();
  const scores = options.flatMap((card): Valued[] => {
    const id = cardId(card);
    if (seen.has(id)) return [];
    seen.add(id);
    return [{ card: id, v: reckoned(self, card, band, mix) }];
  });
  const keptScore = scores.find((s) => s.card === keptId)?.v ?? 0;
  const best = scores.reduce<Valued | null>(
    (top, s) => (s.v > (top?.v ?? keptScore) ? s : top),
    null,
  );
  return { id: best?.card ?? keptId, scores: scores.map((s) => ({ ...s, v: rounded(s.v) })) };
}

/** A fighter's defences rethought, and what changed (for the decision log). */
interface Rethink {
  readonly fighter: PlanFighter;
  readonly changes: readonly Rethought[];
}

function rethink(self: PlanFighter, fighters: readonly PlanFighter[], reads: Reads): Rethink {
  const attacks = seenAttacks(fighters, self, reads);
  const total = Object.values(attacks).reduce((sum, n) => sum + n, 0);
  if (total < adaptsAfter(self)) return { fighter: self, changes: [] };
  const mix = { attacks, total, reads };
  const picks = RANGE_BANDS.map((band) => ({ band, ...bestAt(self, band, mix) }));
  const [close = null, mid = null, far = null] = picks.map((p) => p.id);
  const reactions: Reactions = { close, mid, far };
  const changes = picks.flatMap(({ band, id, scores }): Rethought[] => {
    const was = reactionAt(self, band);
    const from = was ? cardId(was) : null;
    if (from === id) return [];
    return [{ fighterId: self.id, to: id, reason: { k: 'defence', band, from, scores } }];
  });
  return { fighter: { ...self, reactions }, changes };
}

/** Everyone after the round's end: substitutions ready again and defences rethought. */
export interface BetweenRounds {
  readonly fighters: PlanFighter[];
  readonly changes: readonly Rethought[];
}

/**
 * Between rounds: substitutions are ready again, and foes rethink their defences (in a fight
 * that is only watched, both sides do: no one is planning for yours).
 */
export function betweenRounds(
  fighters: readonly PlanFighter[],
  reads: Reads | undefined,
  bothSides = false,
): BetweenRounds {
  const ready = substitutionsReady(fighters);
  if (!reads) return { fighters: ready, changes: [] };
  // Foresight reads what comes at it as a foe does, on either side.
  const rethinks = (f: PlanFighter) =>
    alive(f) && (bothSides || f.side === 'enemy' || hasPerk(f, 'foresight'));
  const done = ready.map((f) => (rethinks(f) ? rethink(f, ready, reads) : { fighter: f }));
  return {
    fighters: done.map((d) => d.fighter),
    changes: done.flatMap((d) => ('changes' in d ? d.changes : [])),
  };
}
