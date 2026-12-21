import { MAX_HEALTH } from '@/systems/vitals';

import type { PlanFighter, PlanState } from '../../state';
import { calledFighter } from '../../state';

/**
 * The race a look ahead is scored on (`value.ts`): how much health a side lost between two points
 * of a fight, body by body. Summons come and go (`summons.ts`), so the race follows each body
 * rather than summing a side's health: a body that arrives counts from the health it arrived with
 * (arriving is not healing), one that goes home counts the health it left with (going is not
 * harm), and one beaten or lost for the fight counts as lost whole.
 */

/**
 * A body's health on a human's scale (`MAX_HEALTH`). A bigger body's points (`rules/size.ts`)
 * count as a share of its own, or a huge beast's heals and hurts would weigh nearly twice what
 * they mean; a smaller one's count point for point, never as a whole person.
 */
function scaled(body: PlanFighter, health: number): number {
  return (MAX_HEALTH * Math.max(0, health)) / Math.max(MAX_HEALTH, body.maxHealth);
}

const isEnemy = (f: PlanFighter) => f.side === 'enemy';

/** Shadow clones are their maker's chakra, not bodies of their own (`rules/shadowClones.ts`). */
const counted = (f: PlanFighter, enemy: boolean) =>
  isEnemy(f) === enemy && f.shadowOf === undefined;

function callerIn(state: PlanState, body: PlanFighter): PlanFighter | undefined {
  return body.summoner === undefined
    ? undefined
    : state.fighters.find((f) => f.id === body.summoner);
}

/** The health a body arrived with: as its call brings it (`placed` in `summons.ts`). */
function arrivedWith(state: PlanState, body: PlanFighter): number {
  const call = callerIn(state, body)?.calls?.find((c) => c.id === body.callId);
  return call ? calledFighter(call.body, body.side).health : body.maxHealth;
}

/** The health a body that left the field took with it: none if it was beaten or lost. */
function leftWith(state: PlanState, body: PlanFighter): number {
  const caller = callerIn(state, body);
  const callId = body.callId;
  if (!caller || callId === undefined) return body.health;
  const lost =
    caller.summonFates?.[callId] === 'fell' || (caller.summonsLost ?? []).includes(callId);
  if (lost) return 0;
  const share = caller.summonShares?.[callId];
  return share === undefined ? body.health : share * body.maxHealth;
}

/** Health one side lost from `start` to `end`, on the human scale. */
export function healthLost(start: PlanState, end: PlanState, enemy: boolean): number {
  const before = start.fighters.filter((f) => counted(f, enemy));
  const after = end.fighters.filter((f) => counted(f, enemy));
  const stayed = before.reduce((sum, b) => {
    const a = after.find((f) => f.id === b.id);
    const health = a ? a.health : leftWith(end, b);
    return sum + scaled(b, b.health) - scaled(b, health);
  }, 0);
  const arrived = after
    .filter((a) => !before.some((b) => b.id === a.id))
    .reduce((sum, a) => sum + scaled(a, arrivedWith(end, a)) - scaled(a, a.health), 0);
  return stayed + arrived;
}
