import type { CombatTechnique, RangeBand } from '../../contract';
import { attackBands, canAttackFrom, homeBand, namesReach } from '../../rules/kit';
import { RANGE_BANDS } from '../../rules/range';
import { isWounding } from '../../rules/verbs';
import { affords } from './effort';
import { fitsBand, meansMissing, strikeCard, type Card } from './cards';
import type { PlanFighter } from './state';
import { cardWorth } from './worth';

/**
 * How a fighter fights, read once from their kit: where their worth is, what they are known by
 * and what they keep chakra for. Every attack that wounds (a hold alone wins no fight) is weighed
 * by what it does (`cardWorth`: every effect, its hits, the conditions it leaves, what it costs
 * from a full tank) against an equal (a copy of the fighter, as the academy reads a technique,
 * `equalHitShare`), never by its leading effect's power alone, and only what they can pay for
 * from a full tank counts. Where
 * they fight (`keepAt`), where they step home to, the pacing finisher, the mind's home distance
 * and the planner's sense of home all read this one model.
 */

/** A step costs a turn and may fail: only a clearly better attack is worth it (×). */
export const STEP_WORTH = 1.25;
/** How many techniques a fighter is known by. */
const SIGNATURE_SIZE = 3;

export interface FighterModel {
  /**
   * Where the kit leans: the distance most of its attacks reach (`homeBand`: a trait, else a vote
   * of the attacks). Not where they fight, but what they have to throw from range: a kit that
   * leans close holds no one off (`zoning.ts`), and a move with nowhere named lands here
   * (`footwork.ts`, which reads `homeBand` itself: it sits below this model).
   */
  readonly lean: RangeBand;
  /** The distance they fight from: the lean, unless their worth is clearly elsewhere. */
  readonly home: RangeBand;
  /** Whether they make for home before anything else (`keepAt`). */
  readonly makesForHome: boolean;
  /** What their best attack is worth at each distance, in an equal's health. */
  readonly atBand: Readonly<Record<RangeBand, number>>;
  /** The techniques they are known by: those worth most from home, best first. */
  readonly signature: readonly string[];
  /** Wounding techniques a full tank pays for, worth most first: the first is their finisher. */
  readonly finishers: readonly string[];
}

interface Weighed {
  readonly card: Card;
  readonly band: RangeBand;
  readonly worth: number;
}

/** The fighter at the fight's start: every pool full, nothing holding them. */
function fresh(f: PlanFighter): PlanFighter {
  const { breath: _breath, ...rest } = f;
  return { ...rest, chakra: f.maxChakra, sealed: 0 };
}

/** The equal a kit is weighed against: the fighter themself, across the field. */
function equalOf(f: PlanFighter): PlanFighter {
  const side = f.side === 'enemy' ? 'player' : 'enemy';
  return { ...f, id: `${f.id}~equal`, side, isPlayer: false, hidden: false, perks: [], traits: [] };
}

/** Whether a card attacks from this distance in this kit, and is theirs to pay for. */
function attacksHere(f: PlanFighter, card: Card, band: RangeBand): boolean {
  if (!fitsBand(card, band, f) || meansMissing(f, card) !== null) return false;
  if (card.kind === 'strike') return canAttackFrom(f, band);
  if (card.kind !== 'jutsu' || !isWounding(card.technique)) return false;
  const reaches = canAttackFrom(f, band) || namesReach(card.technique, band);
  return reaches && affords(f, card.technique);
}

function weighAll(f: PlanFighter): Weighed[] {
  const self = fresh(f);
  const equal = equalOf(self);
  const fighters = [self, equal];
  // What a card does, not the risk of a crowder breaking its seals: that is weighed in the moment,
  // against the foe really in reach (`crowding.ts`), so the equal never crowds.
  const where = { fighters, crowding: false } as const;
  const cards: Card[] = [
    strikeCard(self),
    ...self.techniques.map((technique): Card => ({ kind: 'jutsu', technique })),
  ];
  return RANGE_BANDS.flatMap((band) =>
    cards
      .filter((card) => attacksHere(self, card, band))
      .map((card) => ({
        card,
        band,
        worth: cardWorth(self, equal, card, { ...where, band }) ?? 0,
      })),
  );
}

function bestAt(weighed: readonly Weighed[], band: RangeBand): number {
  return Math.max(0, ...weighed.filter((w) => w.band === band).map((w) => w.worth));
}

const gap = (a: RangeBand, b: RangeBand) =>
  Math.abs(RANGE_BANDS.indexOf(a) - RANGE_BANDS.indexOf(b));

/**
 * Home: a kit that attacks from one distance only (a brawler) fights there; anyone else where
 * their kit leans (`homeBand`), unless their attack somewhere else is clearly worth more. Then
 * it is the nearest such distance about as good as the best (every step costs a turn).
 */
function homeOf(f: PlanFighter, leans: RangeBand, atBand: Record<RangeBand, number>): RangeBand {
  const bands = attackBands(f);
  if (bands.length === 1 && bands[0]) return bands[0];
  const top = Math.max(...RANGE_BANDS.map((b) => atBand[b]));
  const worthIt = RANGE_BANDS.filter(
    (b) => atBand[b] > atBand[leans] * STEP_WORTH && atBand[b] * STEP_WORTH >= top,
  );
  return worthIt.sort((a, b) => gap(a, leans) - gap(b, leans))[0] ?? leans;
}

/**
 * They make for home first when their kit attacks from nowhere else, home isn't where the kit
 * leans, or nothing anywhere else comes close to what they do there.
 */
function makesFor(f: PlanFighter, at: Pick<FighterModel, 'lean' | 'home' | 'atBand'>): boolean {
  const { lean, home, atBand } = at;
  if (attackBands(f).length === 1 || home !== lean) return true;
  return RANGE_BANDS.every((b) => b === home || atBand[b] * STEP_WORTH < atBand[home]);
}

/** Technique ids by their best worth anywhere, best first; a stable sort keeps kit order. */
function ranked(weighed: readonly Weighed[], keep: (t: CombatTechnique) => boolean): string[] {
  const best = new Map<string, number>();
  for (const { card, worth } of weighed) {
    if (card.kind !== 'jutsu' || !keep(card.technique)) continue;
    best.set(card.technique.id, Math.max(worth, best.get(card.technique.id) ?? 0));
  }
  return [...best.keys()].sort((a, b) => (best.get(b) ?? 0) - (best.get(a) ?? 0));
}

function modelFor(f: PlanFighter): FighterModel {
  const weighed = weighAll(f);
  const atBand = { close: 0, mid: 0, far: 0 };
  for (const band of RANGE_BANDS) atBand[band] = bestAt(weighed, band);
  const lean = homeBand(f);
  const home = homeOf(f, lean, atBand);
  return {
    lean,
    home,
    makesForHome: makesFor(f, { lean, home, atBand }),
    atBand,
    signature: ranked(
      weighed.filter((w) => w.band === home),
      () => true,
    ).slice(0, SIGNATURE_SIZE),
    finishers: ranked(weighed, isWounding),
  };
}

/**
 * Kept per fighter for as long as their kit and body are the same: the techniques array a fight
 * gives each fighter (`bodyFrom`) lives as long as the fight, and a body that changes (an empower,
 * a technique copied) is read afresh.
 */
const MODELS = new WeakMap<readonly CombatTechnique[], Map<string, FighterModel>>();

function keyOf(f: PlanFighter): string {
  const held = f.gear.held?.weaponClass ?? '';
  return [f.id, f.maxChakra, f.size ?? '', held, f.traits.join(), ...Object.values(f.attributes)]
    .map(String)
    .join('|');
}

/** This fighter's model, read once and kept. */
export function fighterModel(f: PlanFighter): FighterModel {
  const byBody = MODELS.get(f.techniques) ?? new Map<string, FighterModel>();
  MODELS.set(f.techniques, byBody);
  const key = keyOf(f);
  const known = byBody.get(key);
  if (known) return known;
  const model = modelFor(f);
  byBody.set(key, model);
  return model;
}

/** Where this fighter fights from. */
export function homeOfFighter(f: PlanFighter): RangeBand {
  return fighterModel(f).home;
}

/** What the fighter's best attack is worth at a distance. */
export function attackWorthAt(f: PlanFighter, band: RangeBand): number {
  return fighterModel(f).atBand[band];
}
