import { settledDelivery, type Delivery } from '@/systems/techniques';

import type { CombatTechnique } from '../../contract';
import { reachOf } from '../range';

/**
 * How a technique reaches its target: as its structure settles it (`settledDelivery`), else as
 * written on it (`TechniqueDef.tags.delivery`, validated on every technique of every pack). A
 * technique that never says (a riposte, a hold, a technique made before the forge asked) falls
 * back on a guess from its art and reach, which says so (`sure: false`). Words never decide it.
 */

type Tech = Pick<CombatTechnique, 'discipline' | 'effects' | 'reach'>;

/** What the art and reach suggest when nothing else does: a guess. */
function byArt(t: Tech): Delivery {
  const reach = reachOf({ ...t, id: '', name: '', chakraCost: 0 });
  const closeOnly = reach.length === 1 && reach[0] === 'close';
  switch (t.discipline) {
    case 'taijutsu':
      return reach.includes('close') ? 'strike' : 'thrown';
    case 'kenjutsu':
      // Never asked: a blade art's weapon is settled first. Kept for the exhaustive switch.
      return 'weapon';
    case 'genjutsu':
      return 'senses';
    case 'fuuinjutsu':
      return closeOnly ? 'touch' : 'thrown';
    case 'ninjutsu':
      return closeOnly ? 'strike' : 'thrown';
  }
}

/** How a technique reaches its target, and whether its structure is sure of it. */
export function readDelivery(t: Tech): { readonly value: Delivery; readonly sure: boolean } {
  const settled = settledDelivery(t);
  return settled ? { value: settled, sure: true } : { value: byArt(t), sure: false };
}
