import type { PersonDef } from '@/content';
import type { Limits, StatId, Stats } from '@/systems/stats';

import type { GameContext } from '../context';
import { personLineFrom } from '../exam/personLine';
import { readinessShortfall, readinessStandard } from '../exam/readiness';
import type { GameState } from '../state';

/**
 * What a genin drills towards (`docs/design/genin-growth-plan.md`): the stat their readiness
 * shortfall names, the one answer the exam's blockers read too, so a genin works at what they
 * are judged on. Your teammates are steered by your sensei's standard; anyone else is held to
 * the default, since the save keeps no sensei for other teams. Read from their stats on each
 * day they grow, never stored.
 */

/** A genin's goal for a day, from their stats that day; null once they are ready. */
export type GoalOf = (stats: Stats) => StatId | null;

/** How to read this genin's goal as they grow: their standard and limits, looked up once. */
export function goalReader(
  state: GameState,
  ctx: GameContext,
  person: PersonDef,
  limits: Limits | undefined,
): GoalOf {
  const teammate = state.people.team?.teammateIds.includes(person.id) === true;
  const standard = teammate ? readinessStandard(state, ctx) : undefined;
  return (stats) =>
    readinessShortfall(personLineFrom(person, stats, ctx), standard, limits)?.stat ?? null;
}
