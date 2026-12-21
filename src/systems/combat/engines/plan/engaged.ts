import { groupsOf, standsFor, type Group } from './groups';
import type { Engagement } from './exchangeShape';
import { fighterIn, type PlanFighter, type Round } from './state';

/**
 * Who is engaged with whom (`docs/design/engagement-groups-plan.md`): the pairs kept as `engaged`
 * that still stand in one group, and what that does to a defence. A fighter engaged with someone
 * slips an attack from outside their engagements less well: a shot from beyond the group, or a
 * blow from a group member they aren't trading with (`distraction`, read in the avoid roll).
 * Turning your back on them is `engagement.ts`.
 */

/** How much of their slips an engaged fighter keeps against an attack from outside. */
export const DISTRACTED_SLIPS = 0.7;

/** The groups as a round stands, read once a round: every avoid roll may ask (`groupsOf`). */
const GROUPS = new WeakMap<Round, readonly Group[]>();
export function groupsIn(round: Round): readonly Group[] {
  const known = GROUPS.get(round);
  if (known) return known;
  const groups = groupsOf(round);
  GROUPS.set(round, groups);
  return groups;
}

/** Whether two fighters stand in one group. */
export function within(groups: readonly Group[], a: string, b: string): boolean {
  return groups.some((g) => g.includes(a) && g.includes(b));
}

/** The one a pair names besides `id`, if it names `id` at all. */
function partnerOf([a, b]: Engagement, id: string): string | undefined {
  if (a === id) return b;
  return b === id ? a : undefined;
}

/** The foes a fighter is engaged with: in their group, and trading blows with them. */
export function engagedIn(round: Round, groups: readonly Group[], id: string): string[] {
  return (round.engaged ?? []).flatMap((pair) => {
    const other = partnerOf(pair, id);
    return other !== undefined && within(groups, id, other) ? [other] : [];
  });
}

/** The foes a fighter is engaged with (`engagedIn`, the groups read from the round). */
export function engagedWith(round: Round, id: string): string[] {
  const named = (round.engaged ?? []).some((pair) => partnerOf(pair, id) !== undefined);
  return named ? engagedIn(round, groupsIn(round), id) : [];
}

/**
 * What distraction leaves of a fighter's slips against this attacker: all, unless engaged with
 * someone else. A shadow clone's blow comes from whom it stands for (`standsFor`).
 */
export function distraction(round: Round, attacker: PlanFighter, targetId: string): number {
  const engaged = engagedWith(round, targetId);
  if (engaged.length === 0) return 1;
  const from = standsFor(attacker);
  const trading = engaged.some((id) => standsFor(fighterIn(round, id) ?? { id }) === from);
  return trading ? 1 : DISTRACTED_SLIPS;
}
