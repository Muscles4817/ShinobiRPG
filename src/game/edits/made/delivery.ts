import { DELIVERIES, offersDelivery, type Delivery, type Discipline } from '@/systems/techniques';

/**
 * How a made technique reaches its target. Where its verbs or its art settle it (clones, a
 * field, a power-up, a blade art) the forge doesn't ask; otherwise the maker says, from the ways
 * that may be written for its art (`DELIVERIES_OFFERED`), each in plain words. Only keeping a
 * draft asks for one: a technique made before the forge asked still loads, fights by its art's
 * guess and is flagged to be set.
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

/** A delivery read from untrusted data: one that may be written for the art, else none. */
export function deliveryFrom(raw: unknown, art: Discipline): Delivery | null {
  const first: unknown = Array.isArray(raw) ? raw[0] : undefined;
  const delivery = DELIVERIES.find((d) => d === first);
  return delivery && offersDelivery(art, delivery) ? delivery : null;
}
