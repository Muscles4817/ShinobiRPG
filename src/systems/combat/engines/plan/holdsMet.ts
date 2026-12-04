import type { CombatTechnique } from '../../contract';
import { isWounding } from '../../rules/verbs';
import { throughBlindSpot } from './blindSpot';
import { spunAway, type Spun } from './footwork';
import { shieldStops } from './shield';
import type { Round } from './state';
import type { Aimed } from './wounding';

/**
 * A hold, a seal or a drain meets a ready spin (Palm Rotation) and then an automatic shield
 * before it can take hold; a hit meets them as it lands (`react.ts`). The round after, noted
 * against the spin it met (`spunAway`), and whether it was turned aside.
 */
export function turnedAway(round: Round, aimed: Aimed, t: CombatTechnique): Spun {
  const { actor: attacker, target, rng } = aimed;
  const swap = {
    attacker,
    target,
    what: t.name,
    discipline: t.discipline,
    alsoWounds: isWounding(t),
  };
  const shielded = { attacker, target, what: t.name, illusion: t.discipline === 'genjutsu', rng };
  // A hold through the blind spot meets no spin (`blindSpot.ts`), but still the shield.
  const spun = throughBlindSpot(round, { attacker, target, rng }) ? null : spunAway(round, swap);
  if (spun?.turned) return spun;
  const after = spun?.round ?? round;
  const shield = shieldStops(after, shielded);
  return shield ? { round: shield, turned: true } : { round: after, turned: false };
}
