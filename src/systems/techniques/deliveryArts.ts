import type { Discipline } from './techniques';
import { DELIVERIES, type Delivery } from './tags';

/**
 * Which ways of reaching a target make sense for an art (`tags.ts`): any art may make bodies, fill
 * the field or work on its user alone (what its verbs settle); otherwise an illusion reaches
 * through the eyes, the ears or the senses and nothing else, only an illusion is cast by meeting
 * the eyes, a body is caught and lifted, or run at, only by taijutsu and ninjutsu, and only a
 * blade art reaches with a weapon in hand (a body art's weapon is a fist or a thrown one). Validation
 * holds every technique to it, and the forge offers only what it allows.
 */

const ANY_ART: ReadonlySet<Delivery> = new Set(['body', 'field', 'self']);
const ILLUSION: ReadonlySet<Delivery> = new Set(['eye-contact', 'sound', 'senses']);
const BODY_ON_BODY: ReadonlySet<Delivery> = new Set(['grapple', 'charge']);
const GRAPPLING_ARTS: ReadonlySet<Discipline> = new Set(['taijutsu', 'ninjutsu']);

/** Whether a technique of this art may reach its target this way. */
export function deliverySuitsArt(art: Discipline, delivery: Delivery): boolean {
  if (ANY_ART.has(delivery)) return true;
  if (art === 'genjutsu') return ILLUSION.has(delivery);
  if (delivery === 'eye-contact') return false;
  if (delivery === 'weapon') return art === 'kenjutsu';
  if (BODY_ON_BODY.has(delivery)) return GRAPPLING_ARTS.has(art);
  return true;
}

/** Every way of reaching that suits an art, in the order they are listed. */
export function deliveriesFor(art: Discipline): Delivery[] {
  return DELIVERIES.filter((d) => deliverySuitsArt(art, d));
}
