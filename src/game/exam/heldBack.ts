import type { GameContext } from '../context';
import type { GameState } from '../state';
import { examToday } from './calendar';
import { requirePerson } from '../people/cast';
import { shortfallToday } from '../people/progress';
import { nominationBlocker } from './entry';

/**
 * The exams your team was held back from: a sitting your sensei had nominated you for that
 * passed without your team sitting it because a teammate wasn't ready (one who was ready but
 * unwilling is yours to mend, and doesn't count). Your sensei
 * remembers it, and one who keeps a team together won't hold it back a second time
 * (`replacementRule`). Only a day you stood on is judged: one passed away on a job or the road,
 * by your own choice, is not counted against the team.
 */

/** Whether the action ended an exam day your team was held back from. */
function heldBackOn(before: GameState, now: GameState, ctx: GameContext): boolean {
  if (now.time.day === before.time.day || !examToday(before, ctx)) return false;
  if (before.exams.lastSatDay === before.time.day) return false;
  if (nominationBlocker(before, ctx) !== null) return false;
  return (before.people.team?.teammateIds ?? []).some(
    (id) => shortfallToday(before, ctx, requirePerson(before, ctx, id)) !== null,
  );
}

/**
 * After an action that ended an exam day: the state with that day counted, when your team was
 * held back from it (judged as the day stood before the action, before anyone grew overnight).
 */
export function noteHeldBack(before: GameState, now: GameState, ctx: GameContext): GameState {
  if (!heldBackOn(before, now, ctx)) return now;
  return { ...now, exams: { ...now.exams, heldBack: now.exams.heldBack + 1 } };
}
