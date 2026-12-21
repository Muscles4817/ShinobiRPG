import { alive } from '../../rules/body';
import { keepsOffField, stillFighting } from './sharedMind';
import type { PlanFighter } from './state';

/** Who stands in an exchange, and who has already spent their turn in it (a clash, `clash.ts`). */
interface Turns {
  readonly fighters: readonly PlanFighter[];
  readonly acted?: readonly string[] | undefined;
}

/**
 * Whether a fighter is ready to take a turn in this exchange: up, not already spent in a clash,
 * and not a mind's source or a body its mind has left (`sharedMind.ts`). The exchange's divider
 * names these as its acting order; a turn is also skipped once the fight is decided (`round.ts`).
 */
export function readyToAct(round: Turns, fighter: PlanFighter): boolean {
  if (!alive(fighter) || round.acted?.includes(fighter.id)) return false;
  return !keepsOffField(fighter) && stillFighting(round.fighters, fighter);
}
