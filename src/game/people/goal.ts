import type { PersonDef, SenseiLens } from '@/content';
import type { Aptitude, Limits, StatId, Stats } from '@/systems/stats';

import type { GameContext } from '../context';
import { personLineFrom } from '../exam/personLine';
import { readinessShortfall, readinessStandard, type Shortfall } from '../exam/readiness';
import { waysOf } from '../sensei/generate';
import { lensPick } from '../sensei/lens';
import type { GameState } from '../state';
import { findPerson } from './cast';

/**
 * What a genin drills towards (`docs/design/genin-growth-plan.md`): the stat their readiness
 * shortfall names, the one answer the exam's blockers read too, so a genin works at what they
 * are judged on. Your teammates are steered by your sensei: their standard, and a rounded
 * sensei's lens among the skills that would close the gap, as with your assignment. Anyone
 * else is held to the default, since the save keeps no sensei for other teams. Read from their
 * stats on each day they grow, never stored.
 */

/** Who a genin grows towards: their limits and talent, looked up once for a catch-up. */
export interface GrowingGenin {
  readonly person: PersonDef;
  readonly aptitude: Aptitude;
  readonly limits: Limits | undefined;
}

/** Your sensei's lens over a teammate, if you have a sensei. */
function steeringLens(state: GameState, ctx: GameContext): SenseiLens | null {
  const senseiId = state.people.team?.senseiId;
  const sensei = senseiId ? findPerson(state, ctx, senseiId) : undefined;
  return (sensei && waysOf(sensei)?.lens) ?? null;
}

/**
 * How to read this genin's shortfall as they grow: their standard, lens and limits, looked up
 * once; then, from their stats on any day, what they lack and the stat they work (their goal).
 * `teammate` reads them as your sensei would (a replacement is judged as one before joining).
 */
export function shortfallReader(
  state: GameState,
  ctx: GameContext,
  genin: GrowingGenin,
  teammate = state.people.team?.teammateIds.includes(genin.person.id) === true,
): (stats: Stats) => Shortfall | null {
  const { person, aptitude, limits } = genin;
  const standard = teammate ? readinessStandard(state, ctx) : undefined;
  const lens = teammate ? steeringLens(state, ctx) : null;
  // A genin knows what they will never grow; a lens passes those over.
  const hopeless = (stat: StatId) => aptitude[stat] <= 0;
  return (stats) => {
    const choose = lens
      ? (candidates: readonly StatId[]) => lensPick({ stats, aptitude, hopeless }, lens, candidates)
      : undefined;
    const line = personLineFrom(person, stats, ctx);
    return readinessShortfall(line, standard, { limits, choose });
  };
}
