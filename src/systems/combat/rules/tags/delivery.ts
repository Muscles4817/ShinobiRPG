import type { Delivery, Verb } from '@/systems/techniques';

import type { CombatTechnique } from '../../contract';
import { reachOf } from '../range';

/**
 * How a technique reaches its target, where its structure settles it (`tagsOf`): its verbs, or
 * kenjutsu's weapon. Anything else is written on the technique (`TechniqueDef.tags.delivery`,
 * validated on every technique of every pack); a technique that never says (a riposte, a hold, a
 * technique made before the forge asked) falls back on a guess from its art and reach, which says
 * so (`sure: false`). Words never decide it.
 */

export interface Read<T> {
  readonly value: T;
  /** False when the reading fell back on a guess rather than something the technique is. */
  readonly sure: boolean;
}

type Tech = Pick<CombatTechnique, 'discipline' | 'effects' | 'reach'>;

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

function onlyVerbs(t: Tech, verbs: ReadonlySet<Verb>): boolean {
  return t.effects.length > 0 && t.effects.every((e) => verbs.has(e.verb));
}

/** What a technique's verbs alone say about how it reaches, when they say enough. */
function byVerbs(t: Tech): Delivery | null {
  if (onlyVerbs(t, BODY_VERBS)) return 'body';
  if (t.effects.some((e) => e.verb === 'field')) return 'field';
  if (t.effects.some((e) => e.verb === 'substitute' && e.spins)) return 'burst';
  if (onlyVerbs(t, SELF_VERBS)) return 'self';
  return null;
}

/** What the art and reach suggest when nothing else does: a guess. */
function byArt(t: Tech): Delivery {
  const reach = reachOf({ ...t, id: '', name: '', chakraCost: 0 });
  const closeOnly = reach.length === 1 && reach[0] === 'close';
  switch (t.discipline) {
    case 'taijutsu':
      return reach.includes('close') ? 'strike' : 'thrown';
    case 'kenjutsu':
      return 'weapon';
    case 'genjutsu':
      return 'senses';
    case 'fuuinjutsu':
      return closeOnly ? 'touch' : 'thrown';
    case 'ninjutsu':
      return closeOnly ? 'strike' : 'thrown';
  }
}

/** How a technique's structure says it reaches, or null where it must be written. */
function structuralDelivery(t: Tech): Delivery | null {
  return byVerbs(t) ?? (t.discipline === 'kenjutsu' ? 'weapon' : null);
}

/** How a technique reaches its target, and whether its structure is sure of it. */
export function readDelivery(t: Tech): Read<Delivery> {
  const settled = structuralDelivery(t);
  return settled ? { value: settled, sure: true } : { value: byArt(t), sure: false };
}
