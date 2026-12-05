import type { CombatTechnique, RangeBand } from '../../contract';
import { attackBands, homeBand } from '../../rules/kit';
import { reachesFrom } from './attacking';
import { RANGE_BANDS } from '../../rules/range';
import { isWounding } from '../../rules/verbs';
import { affords } from './effort';
import { cardId, fitsBand, meansMissing, strikeCard, type Card } from './cards';
import type { SetUpBody } from './setUpBody';
import type { CardId, PlanFighter } from './state';
import { cardWorth } from './worth';

/**
 * How a fighter fights, read once from their kit: where their worth is, what they are known by
 * and what they keep chakra for. Every attack that wounds (a hold alone wins no fight) is weighed
 * by what it does (`cardWorth`: every effect, its hits, the conditions it leaves, what it costs
 * from a full tank) against an equal (a copy of the fighter, as the academy reads a technique,
 * `equalHitShare`), never by its leading effect's power alone, and only what they can pay for
 * from a full tank counts. Where they fight (`keepAt`), where they step home to, the pacing
 * finisher, the mind's home distance and the planner's sense of home all read this one model.
 */

/** A step costs a turn and may fail: only a clearly better attack is worth it (×). */
export const STEP_WORTH = 1.25;
/**
 * Who a fighter is changes only on a clear edge (×): home leaves the kit's lean, and a fighter
 * makes for home before anything, only when their attack there is worth this much more than
 * elsewhere. `STEP_WORTH` prices one step for one better attack; an identity is paid for every
 * time the fight moves them off it, and the same card read at two distances against an equal
 * already differs by around a tenth (the far gap's harder read, a dodge's odds). So an identity
 * asks for a step's edge past that reading's own spread: 1.25 × 1.1, rounded up to 1.4. A kit
 * that attacks from one distance only is that distance's whatever the numbers say.
 */
const IDENTITY_EDGE = 1.4;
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
  /** What each attack of theirs is worth at each distance it attacks from, by card id. */
  readonly cardsAt: Readonly<Record<RangeBand, Readonly<Partial<Record<CardId, number>>>>>;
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

/** A pool as it is before a fight spends it. */
function full<P extends { readonly count: number; readonly cap: number }>(pool: P): P {
  return { ...pool, count: pool.cap };
}

/**
 * The fighter's kit and body alone, every pool full, their stats and gifts as set up
 * (`setUpBody.ts`): nothing the fight has done to them (uses, holds, dazes, clones, a revealed
 * eye, an empower or shroud holding, a sap, a Sense), so the model is the same whenever
 * and wherever it is read (a reload, the worker's copy). Built up from what is kit and body,
 * never by taking fight state away, so a new field of fight state can't leak in.
 */
function bodyOf(f: PlanFighter): PlanFighter {
  // As set up, never as the fight has changed them (an empower, a shroud, a sap, a Sense).
  const { attributes, perks } = f.setUp ?? f;
  const kit: PlanFighter = {
    id: f.id,
    name: f.name,
    side: f.side,
    isPlayer: false,
    attributes,
    // A body for a reckoning, never put in the fight: no change of health to record.
    health: f.maxHealth,
    maxHealth: f.maxHealth,
    chakra: f.maxChakra,
    maxChakra: f.maxChakra,
    techniques: f.techniques,
    perks,
    traits: f.traits,
    hidden: false,
    confused: 0,
    items: [],
    gear: f.gear,
    stunned: 0,
    sealed: 0,
    loadout: { close: [], mid: [], far: [] },
    row: 'front',
  };
  return {
    ...kit,
    ...(f.nature === undefined ? {} : { nature: f.nature }),
    ...(f.size === undefined ? {} : { size: f.size }),
    ...(f.swarm === undefined ? {} : { swarm: full(f.swarm) }),
    ...(f.dust === undefined ? {} : { dust: full(f.dust) }),
  };
}

/**
 * The equal a kit is weighed against: the same stat line across the field, with none of their
 * gifts, traits, hive or dust, so a card is read for what it does to a body like theirs.
 */
function equalOf(self: PlanFighter): PlanFighter {
  const side = self.side === 'enemy' ? 'player' : 'enemy';
  const { swarm: _swarm, dust: _dust, ...rest } = self;
  return { ...rest, id: `${self.id}~equal`, side, perks: [], traits: [] };
}

/**
 * Whether a card attacks from this distance in this kit (`reachesFrom`: an entry is weighed where
 * it lands), wounds, and is theirs to pay for.
 */
function attacksHere(f: PlanFighter, card: Card, band: RangeBand): boolean {
  if (!fitsBand(card, band, f) || meansMissing(f, card) !== null) return false;
  if (!reachesFrom(f, card, band)) return false;
  if (card.kind === 'strike') return true;
  return card.kind === 'jutsu' && isWounding(card.technique) && affords(f, card.technique);
}

/** Every attack of the body (`bodyOf`) at every distance, weighed against an equal. */
function weighAll(self: PlanFighter): Weighed[] {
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

const gap = (a: RangeBand, b: RangeBand) =>
  Math.abs(RANGE_BANDS.indexOf(a) - RANGE_BANDS.indexOf(b));

/**
 * Home: a kit that attacks from one distance only (a brawler) fights there; anyone else where
 * their kit leans (`homeBand`), unless their best attack is somewhere else and clearly worth
 * more (`IDENTITY_EDGE`, the identity's own question). Where they then go is a step's question:
 * the distance nearest the lean whose attack is about as good as the best (`STEP_WORTH`).
 */
function homeOf(
  bands: readonly RangeBand[],
  leans: RangeBand,
  atBand: Record<RangeBand, number>,
): RangeBand {
  if (bands.length === 1 && bands[0]) return bands[0];
  const top = Math.max(...RANGE_BANDS.map((b) => atBand[b]));
  if (!(top > atBand[leans] * IDENTITY_EDGE)) return leans;
  const nearly = RANGE_BANDS.filter((b) => b !== leans && atBand[b] * STEP_WORTH >= top);
  return nearly.sort((a, b) => gap(a, leans) - gap(b, leans))[0] ?? leans;
}

/**
 * They make for home first when their kit attacks from nowhere else, home isn't where the kit
 * leans, or nothing anywhere else comes close to what they do there.
 */
function makesFor(
  bands: readonly RangeBand[],
  at: Pick<FighterModel, 'lean' | 'home' | 'atBand'>,
): boolean {
  const { lean, home, atBand } = at;
  if (bands.length === 1 || home !== lean) return true;
  return RANGE_BANDS.every((b) => b === home || atBand[b] * IDENTITY_EDGE < atBand[home]);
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

type CardsAt = Partial<Record<CardId, number>>;

/** Each attack's worth at a distance, by card id (the best, should a kit hold one twice). */
function cardsAt(weighed: readonly Weighed[], band: RangeBand): CardsAt {
  const cards: CardsAt = {};
  for (const w of weighed) {
    if (w.band !== band) continue;
    const id = cardId(w.card);
    cards[id] = Math.max(w.worth, cards[id] ?? 0);
  }
  return cards;
}

/** The best attack's worth at a distance: nothing when none attacks from it. */
const bestOf = (cards: CardsAt) => Math.max(0, ...Object.values(cards).map((w) => w ?? 0));

function modelFor(f: PlanFighter): FighterModel {
  const weighed = weighAll(f);
  const cards = {
    close: cardsAt(weighed, 'close'),
    mid: cardsAt(weighed, 'mid'),
    far: cardsAt(weighed, 'far'),
  };
  const atBand = { close: bestOf(cards.close), mid: bestOf(cards.mid), far: bestOf(cards.far) };
  const bands = attackBands(f);
  const lean = homeBand(f);
  const home = homeOf(bands, lean, atBand);
  return {
    lean,
    home,
    makesForHome: makesFor(bands, { lean, home, atBand }),
    atBand,
    cardsAt: cards,
    signature: ranked(
      weighed.filter((w) => w.band === home),
      () => true,
    ).slice(0, SIGNATURE_SIZE),
    finishers: ranked(weighed, isWounding),
  };
}

/**
 * The model is a function of the kit and body alone (`bodyOf`), so keeping it changes nothing:
 * by the fighter as they stand (read many times in one choice), else by the body as set up (the
 * object a fight keeps on them, `setUpBody.ts`), their kit (the techniques array a fight gives
 * them) and the rest of the body (gear, size, pools), read afresh when any differs. A fighter
 * from a fight saved before `setUp` keys their stats and gifts in the rest.
 */
type ByKit = WeakMap<readonly CombatTechnique[], Map<string, FighterModel>>;
const BY_FIGHTER = new WeakMap<PlanFighter, FighterModel>();
const BY_SET_UP = new WeakMap<SetUpBody, ByKit>();
const NOT_SET_UP: ByKit = new WeakMap();

/** The rest of the body as a key: everything but the kit, and what `setUp` keys already. */
function restOf(body: PlanFighter, setUp: boolean): string {
  const { techniques: _kit, ...rest } = body;
  if (!setUp) return JSON.stringify(rest);
  const { attributes: _a, perks: _p, ...others } = rest;
  return JSON.stringify(others);
}

function byKitFor(setUp: SetUpBody | undefined): ByKit {
  if (setUp === undefined) return NOT_SET_UP;
  const known = BY_SET_UP.get(setUp);
  if (known) return known;
  const made: ByKit = new WeakMap();
  BY_SET_UP.set(setUp, made);
  return made;
}

/** This fighter's model: the same whenever it is read, kept so it is worked out once. */
export function fighterModel(f: PlanFighter): FighterModel {
  const seen = BY_FIGHTER.get(f);
  if (seen) return seen;
  const body = bodyOf(f);
  const byKit = byKitFor(f.setUp);
  const byRest = byKit.get(f.techniques) ?? new Map<string, FighterModel>();
  byKit.set(f.techniques, byRest);
  const key = restOf(body, f.setUp !== undefined);
  const model = byRest.get(key) ?? modelFor(body);
  byRest.set(key, model);
  BY_FIGHTER.set(f, model);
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

/** What one card of theirs is worth as an attack at a distance: nothing if it is none there. */
export function cardWorthAt(f: PlanFighter, card: CardId, band: RangeBand): number {
  return fighterModel(f).cardsAt[band][card] ?? 0;
}
