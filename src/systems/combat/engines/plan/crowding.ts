import { healAmount } from '../../rules/damage';
import { effectsOf, isPinned } from '../../rules/verbs';
import { cardId, fitsBand, isOffence, needsAim, playable, slotted, type Card } from './cards';
import { crowder, feltCrowding, signsOf } from './closeQuarters';
import { canTarget } from './gate';
import { readsInTheMoment } from './judgement';
import { useful, type Chosen } from './slots';
import type { PlanFighter, Round } from './state';
import { stepChance } from './stepContest';
import { rounded, type CrowdReason } from './whyShape';
import { cardWorth } from './worth';

/**
 * Keeping the seals clear of a crowder (hand signs up close, `closeQuarters.ts`).
 * A mind that reads the fight, about to make hand signs with an able foe close enough to break
 * them, weighs the cards it slotted here (its plan, not the whole kit: what it chose to bring to
 * this distance) by what each is worth after its own chance of coming apart (`cardWorth` counts
 * only the share a cast's seals survive; a signless card risks nothing), and plays the best; a
 * step back for room is taken only when that is worth more: the chance the step is made, times
 * the best they could do from mid, a turn later. The cast itself counts at its worth as an attack;
 * a heal at the health it would bring back; anything else (armour, clones, a trap, an empower)
 * lasts, and counts `LASTING` times the best of the other cards slotted here, which it was
 * chosen over. A cast a crowder has broken before is reckoned riskier (`feltCrowding`).
 *
 * The player's own plan is theirs (`kitPlay` in `priority.ts`): they meet this only when they only
 * watch.
 */

/** Below this chance of the seals coming apart, a caster casts without a second thought. */
const WARY_FROM = 0.25;
/** A turn spent making room is worth this share of what they could do from there next turn. */
const ROOM_LATER = 0.5;
/**
 * A cast that isn't an attack (a field, armour, clones, an empower) lasts: it is reckoned worth
 * this many of the best attack it was chosen over, paying as it lands and at least once more. So
 * it is given up for that attack only when its seals are likelier to come apart than not.
 */
const LASTING = 2;

const STEP_BACK: Card = { kind: 'step', direction: 'back' };
const CLOSE = 'close' as const;

interface Weighing {
  readonly round: Round;
  readonly self: PlanFighter;
  readonly foe: PlanFighter;
  readonly cast: Chosen;
  /** The chance the cast's seals come apart, as the caster reckons it. */
  readonly risk: number;
}

interface Option {
  readonly card: Card;
  readonly target: PlanFighter | undefined;
  /** What it is worth after its own chance of coming apart. */
  readonly worth: number;
}

const worthAt = (w: Weighing, card: Card, band: 'close' | 'mid') =>
  cardWorth(w.self, w.foe, card, { band, fighters: w.round.fighters }) ?? 0;

/** The other cards slotted here that would do something now, each at its worth after risk. */
function alternatives(w: Weighing): Option[] {
  const { round, self, foe } = w;
  const seen = new Set([cardId(w.cast.card)]);
  return slotted(self, CLOSE).flatMap((card): Option[] => {
    const id = cardId(card);
    if (seen.has(id) || !(isOffence(card) || card.kind === 'jutsu')) return [];
    seen.add(id);
    if (!useful(self, card, round)) return [];
    const aimed = needsAim(card);
    if (aimed && canTarget(round, self, card, foe) !== null) return [];
    return [{ card, target: aimed ? foe : undefined, worth: worthAt(w, card, CLOSE) }];
  });
}

/** The health a heal would bring back, as much as is missing. */
function healWorth(self: PlanFighter, card: Card): number {
  if (card.kind !== 'jutsu') return 0;
  const technique = card.technique;
  const healed = effectsOf(technique, 'heal').reduce(
    (sum, effect) => sum + healAmount(self, { technique, effect }),
    0,
  );
  return Math.min(healed, self.maxHealth - self.health);
}

/** What each attack slotted at mid would be worth from there. */
function fromMid(w: Weighing): number[] {
  return slotted(w.self, 'mid')
    .filter((c) => isOffence(c) && playable(w.self, c))
    .map((c) => worthAt(w, c, 'mid'));
}

/**
 * What the cast is worth to the one who chose it, before the chance it comes apart: an attack
 * what it does, a heal what it mends, anything else `LASTING` times the best of the other cards
 * slotted here, which it was chosen over.
 */
function credited(w: Weighing, passedOver: readonly number[]): number {
  const { self, cast } = w;
  if (isOffence(cast.card)) return worthAt(w, cast.card, 'mid');
  const heal = healWorth(self, cast.card);
  return heal > 0 ? heal : LASTING * Math.max(0, ...passedOver);
}

/** What a step back for room is worth: made, then the best they could do from mid. */
function roomWorth(w: Weighing, best: number): number {
  return isPinned(w.self) ? 0 : stepChance(w.round, w.self, w.foe, 'back') * ROOM_LATER * best;
}

/** Every card weighed, the cast first, and the room a step back would make. */
function weighed(w: Weighing): { readonly options: Option[]; readonly room: number } {
  const others = alternatives(w);
  const mid = fromMid(w);
  const raw = credited(
    w,
    others.map((o) => o.worth),
  );
  // An attack's worth up close already counts only the share its seals survive (`cardWorth`).
  const atRisk = isOffence(w.cast.card) ? worthAt(w, w.cast.card, CLOSE) : raw * (1 - w.risk);
  const cast: Option = { card: w.cast.card, target: w.cast.target, worth: atRisk };
  const castThere = fitsBand(w.cast.card, 'mid', w.self) ? raw : 0;
  return { options: [cast, ...others], room: roomWorth(w, Math.max(castThere, ...mid)) };
}

/** What was weighed, for the decision log: only when the fight is traced. */
function reasonsOf(w: Weighing, options: readonly Option[], room: number): readonly CrowdReason[] {
  if (!w.round.decisions) return [];
  return [
    {
      k: 'crowd',
      foe: w.foe.id,
      risk: rounded(w.risk),
      options: options.map((o) => ({ card: cardId(o.card), v: rounded(o.worth) })),
      room: rounded(room),
    },
  ];
}

/** The best of the cards weighed, or a step back when room is worth more; the cast on a tie. */
function insteadOf(w: Weighing): Chosen {
  const { options, room } = weighed(w);
  const reasons = reasonsOf(w, options, room);
  const best = options.reduce((top, o) => (o.worth > top.worth ? o : top));
  if (room > best.worth) return { card: STEP_BACK, target: undefined, why: 'crowded', reasons };
  if (best.card === w.cast.card) {
    return reasons.length === 0
      ? w.cast
      : { ...w.cast, reasons: [...(w.cast.reasons ?? []), ...reasons] };
  }
  return { card: best.card, target: best.target, why: 'crowded', reasons };
}

/** What a wary caster plays, weighing the signs a crowder would break: the cast, or better. */
export function crowdWary(round: Round, self: PlanFighter, chosen: Chosen): Chosen {
  if (!self.crowdable || self.ownPlan) return chosen;
  if (!readsInTheMoment(self) || chosen.card.kind !== 'jutsu') return chosen;
  const signs = signsOf(chosen.card.technique);
  const foe = signs > 0 ? crowder(round, self) : undefined;
  const risk = foe ? feltCrowding(self, foe, signs) : 0;
  if (!foe || risk < WARY_FROM) return chosen;
  return insteadOf({ round, self, foe, cast: chosen, risk });
}
