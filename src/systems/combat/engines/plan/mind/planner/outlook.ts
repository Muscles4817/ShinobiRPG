import { MAX_HEALTH } from '@/systems/vitals';

import { alive } from '../../../../rules/body';
import { bandOf } from '../../distance';
import { attackWorthAt } from '../../fighterModel';
import type { PlanFighter, PlanState } from '../../state';

/**
 * The estimate at the end of a look (`docs/design/combat-ai-plan.md` Part 7, "a terminal estimate
 * of the race"): the look stops after two exchanges, so how the race would end from there is
 * reckoned without playing it. Each side wears the other down at the rate its standing bodies hit
 * from where they stand (`attackWorthAt`, health a turn); the side that would take fewer turns to
 * finish the other is ahead, and its chance of winning is the other's share of the turns. Worth
 * what a win is worth, as the move from where the fight stood.
 */

/** A win or a fall, against health: as the look's own (`value.ts`). */
const ENDED = 150;
/** A side that hits for nothing still finishes nobody: a floor that keeps the turns finite. */
const LEAST_RATE = 0.5;

const counted = (f: PlanFighter, enemy: boolean) =>
  (f.side === 'enemy') === enemy && f.shadowOf === undefined && alive(f);

/** Health a side has left, on the human scale (`race.ts`). */
function lifeLeft(state: PlanState, enemy: boolean): number {
  return state.fighters
    .filter((f) => counted(f, enemy))
    .reduce((sum, f) => sum + (MAX_HEALTH * f.health) / Math.max(MAX_HEALTH, f.maxHealth), 0);
}

/** Health a side takes off the other a turn, from where its bodies stand. */
function rate(state: PlanState, enemy: boolean): number {
  const hits = state.fighters
    .filter((f) => counted(f, enemy))
    .reduce((sum, f) => sum + attackWorthAt(f, bandOf(state, f)), 0);
  return Math.max(LEAST_RATE, hits);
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
