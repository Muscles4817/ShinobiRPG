import { withReadied, type Readied } from '../../rethink';
import type { PlanFighter, PlanState } from '../../state';
import { defencesLooked } from './defence';
import { holdOffsLooked } from './holdOff';

/**
 * A thinking fighter's look between rounds at all it keeps ready: its defences first, then what
 * it holds foes off with, played out with the defences just chosen. One at a time rather than
 * every pairing: they meet only in the turn a shot spends, which the look plays out either way.
 */
export function readinessLooked(opening: PlanState, real: PlanFighter): Readied {
  const defences = defencesLooked(opening, real);
  const defend = (f: PlanFighter) => withReadied(f, { defences, holdOffs: [] });
  const defended = {
    ...opening,
    fighters: opening.fighters.map((f) => (f.id === real.id ? defend(f) : f)),
  };
  return { defences, holdOffs: holdOffsLooked(defended, defend(real)) };
}
