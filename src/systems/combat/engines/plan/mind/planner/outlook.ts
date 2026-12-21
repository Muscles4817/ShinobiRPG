import type { PlanState } from '../../state';
import { reachWorth } from './ground';
import { ENDED, scaled, standingOn } from './sides';

/**
 * The estimate at the end of a look (`docs/design/combat-ai-plan.md` Part 7, "a terminal estimate
 * of the race"): the look stops after two exchanges, so how the race would end from there is
 * reckoned without playing it. Each side wears the other down at the rate its standing bodies hit
 * from where they stand (`attackWorthAt`, health a turn); the side that would take fewer turns to
 * finish the other is ahead, and its chance of winning is the other's share of the turns. Worth
 * what a win is worth, as the move from where the fight stood.
 */

/** A side that hits for nothing still finishes nobody: a floor that keeps the turns finite. */
const LEAST_RATE = 0.5;

/** Health a side has left, on the human scale (`sides.ts`). */
function lifeLeft(state: PlanState, enemy: boolean): number {
  return standingOn(state, enemy).reduce((sum, f) => sum + scaled(f, f.health), 0);
}

/** Health a side takes off the other a turn, from where its bodies stand (`ground.ts`). */
function rate(state: PlanState, enemy: boolean): number {
  return Math.max(LEAST_RATE, reachWorth(state, enemy));
}

/** The chance the given side wins the race from here: its opponent's share of the turns. */
function chance(state: PlanState, enemy: boolean): number {
  if (state.result === 'victory') return enemy ? 0 : 1;
  if (state.result === 'defeat') return enemy ? 1 : 0;
  const mine = lifeLeft(state, !enemy) / rate(state, enemy);
  const theirs = lifeLeft(state, enemy) / rate(state, !enemy);
  return theirs / Math.max(1e-9, mine + theirs);
}

/** What the look did to a side's outlook on the race, in health: a win's worth times the chance gained. */
export function outlookGained(start: PlanState, end: PlanState, enemy: boolean): number {
  return ENDED * (chance(end, enemy) - chance(start, enemy));
}
