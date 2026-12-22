import type { NominationHabit, PersonDef } from '@/content';
import { fillSlots } from '@/core';
import { stageForPair, stageOf } from '@/systems/bonds';

import type { GameContext } from '../context';
import { bondOf, findPerson, requirePerson, villagers } from '../people/cast';
import { personSlots } from '../people/pronouns';
import { shortfallToday } from '../people/progress';
import type { GameState } from '../state';
import { waysOf } from '../sensei/generate';
import { yourShortfall } from './kitReadiness';

/**
 * Who may sit an exam. Your sensei nominates you: they must trust you (a bond stage) and judge
 * you ready (some grades at chūnin level, the rest of you not left behind), and you need a
 * record of jobs done. You sit as a team of three: a teammate who isn't ready or willing can be
 * replaced by another genin who is, but only if your sensei tolerates it, and the one left out
 * takes it hard. A sensei who keeps a team together relents once the team has been held back
 * from an exam (`heldBack.ts`), for a teammate who still isn't ready: a team that has waited out
 * one exam isn't made to wait another for one of its three. Then they find the genin to sit in
 * themselves, any who is ready, where a sensei who allows it leaves you to bring a friend.
 */

/** Your sensei must count you at least a friend before they put your name forward. */
export const NOMINATION_BOND_STAGE = 2;
/** Jobs done before a sensei will nominate you, by how soon they put students forward. */
export const NOMINATION_MISSIONS: Readonly<Record<NominationHabit, number>> = {
  early: 8,
  usual: 10,
  late: 13,
};

/** Jobs this sensei wants to see done before they nominate you. */
export function nominationMissions(sensei: PersonDef): number {
  return NOMINATION_MISSIONS[waysOf(sensei)?.gatekeeping.nominates ?? 'usual'];
}
/** Your sensei must rate you at least this (`game/sensei/state.ts`): kept sessions earn it. */
export const NOMINATION_REGARD = 40;
/** A teammate sits with you once they count you at least this. */
export const TEAMMATE_WILLING_STAGE = 1;
/** A replacement must be a friend, to go into an exam with you. */
export const REPLACEMENT_STAGE = 2;
/** Bond lost with the teammate you leave out. */
export const REPLACEMENT_BOND_HIT = 25;

/** One genin sitting in for a teammate. */
export interface Replacement {
  readonly leaving: string;
  readonly joining: string;
}

export function senseiOf(state: GameState, ctx: GameContext): PersonDef | null {
  const id = state.people.team?.senseiId;
  return id ? (findPerson(state, ctx, id) ?? null) : null;
}

/** Why your sensei won't nominate you yet, or null when they will. */
export function nominationBlocker(state: GameState, ctx: GameContext): string | null {
  const sensei = senseiOf(state, ctx);
  if (!sensei) return 'You need a sensei to nominate you.';
  const name = sensei.name;
  if (stageOf(bondOf(state, sensei.id).points) < NOMINATION_BOND_STAGE) {
    return `${name} doesn’t know you well enough to vouch for you. Be at least ${stageForPair(NOMINATION_BOND_STAGE)}.`;
  }
  if (state.mentor.regard < NOMINATION_REGARD) {
    return fillSlots(
      '{sensei} isn’t sure you take this seriously. Keep the sessions {sensei.they} set{sensei.s} you.',
      personSlots('sensei', sensei),
    );
  }
  const short = yourShortfall(state, ctx);
  if (short) return `${name} doesn’t think you’re ready. You need ${short.text}.`;
  const done = state.standing.missionsCompleted;
  const wanted = nominationMissions(sensei);
  if (done < wanted) {
    return `${name} wants to see more of your work first: ${wanted} jobs done, you have ${done}.`;
  }
  return null;
}

/**
 * A teammate's standing for the exam: why they can't or won't sit it, or null when they will.
 * Your sensei judges them by the same standard as you.
 */
export function teammateBlocker(
  state: GameState,
  ctx: GameContext,
  person: PersonDef,
): string | null {
  // The same shortfall their goal drill and their profile read (`shortfallToday`).
  const gap = shortfallToday(state, ctx, person)?.text;
  const slots = { ...personSlots('mate', person), gap: gap ?? '' };
  if (gap) return fillSlots('{mate} isn’t ready: {mate.they} need{mate.s} {gap}.', slots);
  if (stageOf(bondOf(state, person.id).points) < TEAMMATE_WILLING_STAGE) {
    return fillSlots('{mate} won’t sit it with someone {mate.they} barely know{mate.s}.', slots);
  }
  return null;
}

/**
 * What your sensei says to another genin sitting in at the coming exam: `allowed` for any
 * teammate who can't or won't sit it; `relents` only for one who isn't ready, by a sensei who
 * would rather keep the team but won't hold it back a second time; `refused`.
 */
export type ReplacementRule = 'allowed' | 'relents' | 'refused';

export function replacementRule(state: GameState, ctx: GameContext): ReplacementRule {
  const sensei = senseiOf(state, ctx);
  if (sensei?.sensei?.toleratesReplacement === true) return 'allowed';
  return sensei && state.exams.heldBack > 0 ? 'relents' : 'refused';
}

/** Whether your sensei lets another genin sit in for this teammate at the coming exam. */
export function mayBeReplaced(state: GameState, ctx: GameContext, person: PersonDef): boolean {
  switch (replacementRule(state, ctx)) {
    case 'allowed':
      return teammateBlocker(state, ctx, person) !== null;
    case 'relents':
      return shortfallToday(state, ctx, person) !== null;
    case 'refused':
      return false;
  }
}

/**
 * Genin who could sit in for a teammate: ready by your sensei's standard, not on your team, and
 * your friends, unless your sensei relents and finds them.
 */
export function replacementCandidates(state: GameState, ctx: GameContext): PersonDef[] {
  const team = new Set(state.people.team?.teammateIds ?? []);
  const found = replacementRule(state, ctx) === 'relents';
  return villagers(state, ctx).filter(
    (p) =>
      p.role === 'genin' &&
      !team.has(p.id) &&
      (found || stageOf(bondOf(state, p.id).points) >= REPLACEMENT_STAGE) &&
      shortfallToday(state, ctx, p, true) === null,
  );
}

/** The two genin who would sit with you, after any replacements. */
export function sittingTeam(state: GameState, replacements: readonly Replacement[]): string[] {
  return (state.people.team?.teammateIds ?? []).map(
    (id) => replacements.find((r) => r.leaving === id)?.joining ?? id,
  );
}

function replacementBlocker(state: GameState, ctx: GameContext, r: Replacement): string | null {
  const leaving = requirePerson(state, ctx, r.leaving);
  if (!teammateBlocker(state, ctx, leaving)) return `${leaving.name} is ready to sit it with you.`;
  if (!mayBeReplaced(state, ctx, leaving)) {
    return `${senseiOf(state, ctx)?.name ?? 'Your sensei'} won’t have ${leaving.name} left out for that.`;
  }
  if (!replacementCandidates(state, ctx).some((p) => p.id === r.joining)) {
    const joining = findPerson(state, ctx, r.joining);
    return `${joining?.name ?? 'They'} can’t sit in for a teammate.`;
  }
  return null;
}

/** Why your team can't sit the exam as it stands (with these replacements), or null. */
export function teamBlocker(
  state: GameState,
  ctx: GameContext,
  replacements: readonly Replacement[],
): string | null {
  const team = state.people.team?.teammateIds ?? [];
  if (replacements.some((r) => !team.includes(r.leaving))) return 'That isn’t your teammate.';
  if (new Set(replacements.map((r) => r.joining)).size < replacements.length) {
    return 'One genin can’t sit in for two.';
  }
  if (replacements.length > 0 && replacementRule(state, ctx) === 'refused') {
    return `${senseiOf(state, ctx)?.name ?? 'Your sensei'} won’t hear of it: a team is a team.`;
  }
  for (const r of replacements) {
    const blocker = replacementBlocker(state, ctx, r);
    if (blocker) return blocker;
  }
  // Those sitting in are vouched for above (`replacementCandidates`): ready by your sensei's
  // standard, as a teammate is judged, and a friend or found by your sensei.
  const staying = team.filter((id) => !replacements.some((r) => r.leaving === id));
  for (const id of staying) {
    const blocker = teammateBlocker(state, ctx, requirePerson(state, ctx, id));
    if (blocker) return blocker;
  }
  return null;
}
