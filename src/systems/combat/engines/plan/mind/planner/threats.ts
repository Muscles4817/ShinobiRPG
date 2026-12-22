import { alive } from '../../../../rules/body';
import { distanceBetween } from '../../distance';
import { inSight } from '../../senses';
import type { PlanFighter, PlanState } from '../../state';
import { heaviest } from '../../survival';

/**
 * Threats in hand (`docs/design/combat-ai-plan.md` Part 2b): what can still end the fight, for
 * each side. For every opponent, the share of the life they have left that the heaviest blow
 * anyone on the side could land on them next would take (`heaviest`: what it can pay for, from
 * the distance between them, a seal-maker crowded up close counting only what gets cast), none if
 * they can't be seen. A foe one blow from falling is nearly a body gone, and a side that has its
 * opponents there holds the fight: the control contest is read through this, since whoever holds
 * the bigger threat is the one the other must answer.
 */

/** An opponent one blow from falling: nearly another body gone (`standing.ts`). */
const THREAT_WORTH = 30;

function threatOn(state: PlanState, side: readonly PlanFighter[], target: PlanFighter): number {
  const blows = side
    .filter((a) => alive(a) && a.shadowOf === undefined && inSight(a, target))
    .map((a) => heaviest(a, target, distanceBetween(state, a.id, target.id)));
  const blow = Math.max(0, ...blows);
  return target.health > 0 ? Math.min(1, blow / target.health) : 0;
}

/** How near a side has its opponents to falling, summed over them. */
function threatHeld(state: PlanState, enemy: boolean): number {
  const side = state.fighters.filter((f) => (f.side === 'enemy') === enemy);
  const opponents = state.fighters.filter(
    (f) => (f.side === 'enemy') !== enemy && alive(f) && f.shadowOf === undefined,
  );
  return opponents.reduce((sum, t) => sum + threatOn(state, side, t), 0);
}

/** What one side gained in threats held from `start` to `end`, in health. */
export function threatGained(start: PlanState, end: PlanState, enemy: boolean): number {
  return THREAT_WORTH * (threatHeld(end, enemy) - threatHeld(start, enemy));
}
