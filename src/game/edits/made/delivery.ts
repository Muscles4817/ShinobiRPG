import { readingOf } from '@/systems/combat';
import {
  DELIVERIES,
  deliveriesFor,
  deliverySuitsArt,
  type Delivery,
  type Discipline,
  type TechniqueEffect,
} from '@/systems/techniques';

/**
 * How a made technique reaches its target. Where its verbs or its art settle it (clones, a
 * field, a power-up, a blade art) the forge doesn't ask; otherwise the maker says, from the ways
 * that suit its art, each in plain words. Only keeping a draft asks for one: a technique made
 * before the forge asked still loads, fights by its art's guess and is flagged to be set.
 */

/** What the forge calls each way of reaching. */
export const DELIVERY_LABEL: Readonly<Record<Delivery, string>> = {
  strike: 'A blow, or held in the hand',
  charge: 'A run straight at them',
  grapple: 'Caught and thrown',
  weapon: 'A weapon in hand',
  thrown: 'Thrown across the gap',
  placed: 'Set where they will be',
  breath: 'Breathed or spat out',
  gas: 'A cloud that spreads',
  'eye-contact': 'Through their eyes',
  sound: 'Through their ears',
  senses: 'Over their senses',
  touch: 'A hand laid on them',
  'along-ground': 'Along the ground, as a shadow',
  'from-ground': 'Up out of the ground',
  'from-above': 'Down from overhead',
  burst: 'Out all round you',
  field: 'Over the whole ground',
  threads: 'Threads or wire',
  body: 'Bodies that join the fight',
  self: 'On you alone',
};

/** Ways only a technique's verbs or a blade art give, never offered to choose. */
const SETTLED_ONLY: ReadonlySet<Delivery> = new Set(['weapon', 'field', 'self']);

interface Shaped {
  readonly discipline: Discipline;
  readonly effects: readonly TechniqueEffect[];
}

/** Whether the technique's verbs or art settle how it reaches, so the maker needn't say. */
export function deliverySettled(t: Shaped): boolean {
  return readingOf({ discipline: t.discipline, effects: t.effects }).sure;
}

/** The ways the forge offers a technique of this art to reach its target. */
export function deliveryChoices(art: Discipline): readonly Delivery[] {
  return deliveriesFor(art).filter((d) => !SETTLED_ONLY.has(d));
}

/** A delivery read from untrusted data: one of the list, suited to the art, else none. */
export function deliveryFrom(raw: unknown, art: Discipline): Delivery | null {
  const delivery = DELIVERIES.find((d) => Array.isArray(raw) && d === raw[0]);
  return delivery && deliverySuitsArt(art, delivery) ? delivery : null;
}

/** Why a draft's way of reaching can't be kept, in words; none when it can. */
export function deliveryProblems(t: Shaped & { readonly delivery: Delivery | null }): string[] {
  if (deliverySettled(t)) return [];
  if (t.delivery === null) return ['Say how it reaches its target.'];
  return deliveryChoices(t.discipline).includes(t.delivery)
    ? []
    : ['Choose how it reaches from the ways that suit its art.'];
}
