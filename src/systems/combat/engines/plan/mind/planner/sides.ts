import { MAX_HEALTH } from '@/systems/vitals';

import { alive } from '../../../../rules/body';
import type { PlanFighter, PlanState } from '../../state';

/**
 * Who counts on a side, for every term of the planner's score (`value.ts`): the bodies on it,
 * never a shadow clone (a clone is its maker's chakra, counted there), standing or fallen. A term
 * that weighs only those still fighting takes `standingOn`.
 */

/** A win or a fall, against health (`MAX_HEALTH` a body). */
export const ENDED = 150;

export const isEnemy = (f: PlanFighter): boolean => f.side === 'enemy';

/** The bodies on a side, standing or fallen. */
export function bodiesOf(state: PlanState, enemy: boolean): PlanFighter[] {
  return state.fighters.filter((f) => isEnemy(f) === enemy && f.shadowOf === undefined);
}

/** The bodies on a side still standing. */
export function standingOn(state: PlanState, enemy: boolean): PlanFighter[] {
  return bodiesOf(state, enemy).filter(alive);
}

/**
 * A body's health on a human's scale (`MAX_HEALTH`). A bigger body's points (`rules/size.ts`)
 * count as a share of its own, or a huge beast's heals and hurts would weigh nearly twice what
 * they mean; a smaller one's count point for point, never as a whole person.
 */
export function scaled(body: PlanFighter, health: number): number {
  return (MAX_HEALTH * Math.max(0, health)) / Math.max(MAX_HEALTH, body.maxHealth);
}
