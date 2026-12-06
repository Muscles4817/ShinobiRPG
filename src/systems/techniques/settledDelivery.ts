import type { TechniqueEffect, Verb } from './effects';
import type { Delivery } from './tags';
import type { Discipline } from './techniques';

/**
 * How a technique reaches its target where its structure settles it, for certain: bodies (only
 * summons or clones), a field, a spin, the user alone (only power-ups, healing, hiding and the
 * other verbs on the user), or a blade art's weapon. Anything else is written on the technique
 * (`deliveryArts.ts` says which ways may be); nothing is read from its words.
 */

interface Shaped {
  readonly discipline: Discipline;
  readonly effects: readonly TechniqueEffect[];
}

const SELF_VERBS: ReadonlySet<Verb> = new Set([
  'empower',
  'heal',
  'shroud',
  'conceal',
  'sense',
  'substitute',
  'counter',
  'move',
]);

const BODY_VERBS: ReadonlySet<Verb> = new Set(['summon', 'clone']);

function onlyVerbs(t: Shaped, verbs: ReadonlySet<Verb>): boolean {
  return t.effects.length > 0 && t.effects.every((e) => verbs.has(e.verb));
}

/** What a technique's verbs alone say about how it reaches, when they say enough. */
function byVerbs(t: Shaped): Delivery | null {
  if (onlyVerbs(t, BODY_VERBS)) return 'body';
  if (t.effects.some((e) => e.verb === 'field')) return 'field';
  if (t.effects.some((e) => e.verb === 'substitute' && e.spins)) return 'burst';
  if (onlyVerbs(t, SELF_VERBS)) return 'self';
  return null;
}

/** How a technique's structure says it reaches, or null where it must be written. */
export function settledDelivery(t: Shaped): Delivery | null {
  return byVerbs(t) ?? (t.discipline === 'kenjutsu' ? 'weapon' : null);
}
