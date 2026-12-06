import { DELIVERIES, type Delivery } from './tags';
import type { Discipline } from './techniques';

/**
 * Which ways of reaching a target may be written on a technique of each art (`tags.ts`), where
 * its structure doesn't settle it (`settledDelivery.ts`). A weapon, a field and the user alone
 * come only from structure (a blade art, the field verb, verbs on the user) and are never
 * written. Otherwise an illusion reaches through the eyes, the ears or the senses, or comes as
 * bodies; only an illusion is cast by meeting the eyes; and a body is caught and lifted, or run
 * at, only in taijutsu and ninjutsu. Validation holds every written delivery to it, and the forge
 * offers and reads back only what it allows.
 */

const FROM_STRUCTURE_ONLY: ReadonlySet<Delivery> = new Set(['weapon', 'field', 'self']);
const ILLUSION: ReadonlySet<Delivery> = new Set(['eye-contact', 'sound', 'senses', 'body']);
const BODY_ON_BODY: ReadonlySet<Delivery> = new Set(['grapple', 'charge']);
const GRAPPLING_ARTS: ReadonlySet<Discipline> = new Set(['taijutsu', 'ninjutsu']);

function writable(art: Discipline, delivery: Delivery): boolean {
  if (FROM_STRUCTURE_ONLY.has(delivery)) return false;
  if (art === 'genjutsu') return ILLUSION.has(delivery);
  if (delivery === 'eye-contact') return false;
  if (BODY_ON_BODY.has(delivery)) return GRAPPLING_ARTS.has(art);
  return true;
}

function writableFor(art: Discipline): readonly Delivery[] {
  return DELIVERIES.filter((d) => writable(art, d));
}

/** The ways of reaching that may be written on a technique of each art, in the order listed. */
export const DELIVERIES_OFFERED: Readonly<Record<Discipline, readonly Delivery[]>> = {
  taijutsu: writableFor('taijutsu'),
  ninjutsu: writableFor('ninjutsu'),
  genjutsu: writableFor('genjutsu'),
  kenjutsu: writableFor('kenjutsu'),
  fuuinjutsu: writableFor('fuuinjutsu'),
};

/** Whether this way of reaching may be written on (and offered for) a technique of this art. */
export function offersDelivery(art: Discipline, delivery: Delivery): boolean {
  return DELIVERIES_OFFERED[art].includes(delivery);
}
