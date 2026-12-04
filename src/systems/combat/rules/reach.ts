import type { CombatTechnique, RangeBand } from '../contract';
import type { CombatGear } from '../gearContract';
import { inReach, RANGE_BANDS, reachOf } from './range';
import { isHarmful } from './verbs';
import { heldReach } from './weaponClasses';

/**
 * Where a technique reaches in one fighter's hands: the one answer a fight asks, for a card's
 * reach, a chain's next link, a read of a foe's kit. A technique that names its reach keeps it,
 * whatever is held: it replaces the weapon's, never adds to it. An attack worked through a
 * weapon in hand (`needs.weapon`) reaches as far as that weapon does, the same reach as the
 * wielder's plain strike (`heldReach`: a sword up close, a spear or a chain at mid as well);
 * anything else reaches as its art does (`reachOf`). Without a fighter (a sheet, a finder)
 * `reachOf` reads a blade art as a plain blade's, up close.
 */
export function reachIn(
  wielder: { readonly gear?: CombatGear },
  technique: CombatTechnique,
): readonly RangeBand[] {
  if (technique.reach) return technique.reach;
  // A guard or a parry worked through the blade is ready wherever its art's defences are.
  if (technique.needs?.weapon !== undefined && isHarmful(technique)) return heldReach(wielder);
  return reachOf(technique);
}

/**
 * Where a fighter would rather be: wherever most of their offence reaches in their hands. Brawlers with no
 * techniques want to be close.
 */
export function preferredRange(setup: {
  readonly techniques: readonly CombatTechnique[];
  readonly gear?: CombatGear;
}): RangeBand {
  const offensive = setup.techniques.filter(isHarmful);
  const votes = RANGE_BANDS.map(
    (band) => offensive.filter((t) => inReach(reachIn(setup, t), band)).length,
  );
  const best = Math.max(...votes, 0);
  return best === 0 ? 'close' : (RANGE_BANDS[votes.indexOf(best)] ?? 'close');
}
