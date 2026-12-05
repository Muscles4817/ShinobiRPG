import type { Decision } from '@/systems/combat';
import { findCard } from '@/systems/combat/engines/plan/cards';
import { fighterModel } from '@/systems/combat/engines/plan/fighterModel';
import { GIVE_UP_AFTER, givenUp } from '@/systems/combat/engines/plan/keepTrying';
import type { PlanFighter, PlanState } from '@/systems/combat/engines/plan/state';

import { invariantBroken } from './invariant';

/**
 * How fighters behave, checked after every act the benches already play (`storyCheck.ts`), so it
 * costs no fights of its own. Two of the behaviours the bench holds are the gate's
 * (`plan/gate.ts`), which `storyCheck` already holds every played attack to: no blade art without
 * a blade in hand (`meansMissing`), and nothing aimed at a target it doesn't fit (`fitsTarget`).
 * The rest are here:
 *
 * - no one is stuck losing steps forever: a fighter who has given up on getting where they make
 *   for, from where they stand (`givenUp`), loses no more tries there; only one who chose to keep
 *   trying every exchange, or whose plan does nothing from where they stand, keeps on;
 * - an open foe is finished with the fighter's finisher (`finisher.ts`): every turn chosen as a
 *   finisher plays one their model ranks, the finisher their pacing keeps chakra for;
 * - every decision carries its reasons (`reasonsCheck.ts`, checked as each traced fight ends).
 *
 * A broken invariant throws, naming the fighter.
 */

function fail(what: string, detail: unknown): never {
  return invariantBroken('Behaviour', what, detail);
}

/** Whether they would have given up before the last try they lost. */
function hadGivenUp(f: PlanFighter): boolean {
  const lost = f.lostSteps;
  if (lost === undefined || lost.count <= GIVE_UP_AFTER) return false;
  return givenUp({ ...f, lostSteps: { ...lost, count: GIVE_UP_AFTER } }, lost.at);
}

/** No one loses a try for where they make for after giving up on it from there. */
function notStuck(plan: PlanState): void {
  const stuck = plan.fighters.find(hadGivenUp);
  if (stuck) fail(`${stuck.id} kept losing steps after giving up`, stuck.lostSteps);
}

/** A finisher played is one of the finishers the fighter's model ranks (what pacing saves for). */
function finisherRanked(plan: PlanState, decision: Decision): void {
  if (decision.why !== 'finisher' || decision.phase !== 'turn') return;
  const self = plan.fighters.find((f) => f.id === decision.fighterId);
  const card = self ? findCard(self, decision.card) : null;
  if (!self || card?.kind !== 'jutsu') fail('a finisher that is no technique', decision);
  const finishers = fighterModel(self).finishers;
  if (!finishers.includes(card.technique.id)) fail('a finisher the model never ranked', decision);
}

/**
 * Checks a planned fight's behaviour after an act; `from` is the fight it was played from, both
 * as `storyCheck` has already decoded them.
 */
export function checkBehaviour(plan: PlanState, from: PlanState | null): void {
  notStuck(plan);
  const decisions = plan.decisions ?? [];
  const seen = from?.decisions?.length ?? 0;
  // A new bout starts the log afresh (`carriedIn.ts`): then all of it is new.
  const fresh = decisions.length >= seen ? decisions.slice(seen) : decisions;
  for (const decision of fresh) finisherRanked(plan, decision);
}
