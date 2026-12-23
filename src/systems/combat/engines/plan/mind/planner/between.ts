import type { Readied } from '../../rethink';
import type { PlanFighter, PlanState } from '../../state';
import { DEFENCES } from './defence';
import { HOLD_OFFS } from './holdOff';
import { keptIn, looked, lookingFrom } from './readying';

/**
 * A thinking fighter's look between rounds at all it keeps ready: its defences first, then what
 * it holds foes off with, played out with the defences just chosen. One at a time rather than
 * every pairing: they meet only in the turn a shot spends, which the look plays out either way.
 * The fight as it sees it is built once for both.
 */
export function readinessLooked(opening: PlanState, real: PlanFighter): Readied {
  const looking = lookingFrom(opening, real);
  if (!looking) return {};
  const defence = looked(looking, DEFENCES);
  return { defence, holdOff: looked(keptIn(looking, 'defence', defence), HOLD_OFFS) };
}
