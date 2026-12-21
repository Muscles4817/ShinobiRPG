import { bandOf } from '../../distance';
import { attackWorthAt } from '../../fighterModel';
import type { PlanState } from '../../state';
import { standingOn } from './sides';

/**
 * The ground contest (`docs/design/combat-ai-plan.md` Part 2b): where the fight happens, read as
 * the reach gap, not the raw distance. Every standing body is worth what its best attack does
 * from where it stands now (`attackWorthAt`: the fighter model's reckoning against an equal, in
 * health a turn), so a side gains when its fighters stand where they hit hard and its opponents
 * where they don't: in my range, out of yours. Ending at a good distance is worth about one more
 * turn there, since the look ahead stops before that turn is played.
 */

/** Turns past the look a distance is reckoned to hold. */
const GROUND_TURNS = 1;

/** Shadow clones are their maker's chakra, not bodies of their own (`rules/shadowClones.ts`). */
export function reachWorth(state: PlanState, enemy: boolean): number {
  return standingOn(state, enemy).reduce((sum, f) => sum + attackWorthAt(f, bandOf(state, f)), 0);
}

/** What one side gained in reach from `start` to `end`, in health. */
export function groundGained(start: PlanState, end: PlanState, enemy: boolean): number {
  return GROUND_TURNS * (reachWorth(end, enemy) - reachWorth(start, enemy));
}
