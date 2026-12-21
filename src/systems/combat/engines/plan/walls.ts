import type { WallSize } from '@/systems/techniques';

import { alive, chakraCost } from '../../rules/body';
import { substitutable } from '../../rules/verbs';
import { groupsIn } from './engaged';
import { standsFor } from './groups';
import { told, type Bank } from './fresh';
import { raised, substitution, type Raising, type Swap, type Swapped } from './footwork';
import { readyDefences } from './readiness';
import { fighterIn, type PlanFighter, type Round } from './state';

/**
 * Walls raised over a teammate (`docs/design/engagement-groups-plan.md`, "Walls"). A wall here is
 * a substitution declared as a barrier (`TechniqueDef.wall`), not every elemental one; its maker
 * keeps it ready as any substitution, for their own sake as before. It also shelters their side
 * of their group against an attack from outside it, never against a foe in it (a foe already
 * engaged is always in it): a small wall one teammate a round besides its maker, a big wall all of
 * them. It is raised by the one rule of every substitution (`raised`, `footwork.ts`). Without a
 * teammate in a group nothing changes, so one on one it is only a substitution.
 */

const SHELTERS: Bank = {
  id: 'wall-shelters',
  lines: [
    '{m} throw{m.s} {wall} up in front of {t}, and it takes {a.poss} {what}.',
    '{m.poss} {wall} rises between {t} and {a.poss} {what}, and takes it.',
    '{a.poss} {what} meets {m.poss} {wall}, raised in front of {t}.',
  ],
};

const BREAKS: Bank = {
  id: 'wall-shelter-breaks',
  lines: [
    '{m} throw{m.s} {wall} up in front of {t}, but {a.poss} {what} breaks straight through it.',
    '{a.poss} {what} tears through the {wall} {m} raise{m.s} before {t}.',
  ],
};

/** Whether a wall still has room for this teammate this round: a small one shelters one. */
function hasRoom(maker: PlanFighter, size: WallSize, teammate: string): boolean {
  return size === 'big' || maker.sheltering === undefined || maker.sheltering === teammate;
}

/** The wall a mate raises over this teammate, if they keep one ready and can still raise it. */
function raisedBy(round: Round, maker: PlanFighter, swap: Swap): Raising | undefined {
  if (maker.substituteSpent === true || !alive(maker)) return undefined;
  const card = substitution(readyDefences(maker, round));
  const size = card?.technique.wall;
  if (!card || !size || !hasRoom(maker, size, swap.target.id)) return undefined;
  const cost = chakraCost(maker, card.technique);
  if (maker.chakra < cost) return undefined;
  const marks = size === 'small' ? { sheltering: swap.target.id } : {};
  return { maker, card, cost, swap, marks };
}

/** The first mate in the target's group with a wall up that can still shelter them. */
function wallOver(round: Round, swap: Swap): Raising | undefined {
  const { target, attacker } = swap;
  // A wall stands in front: what comes up from the ground beneath (a trap) goes under it.
  if (!substitutable(swap.discipline) || swap.came === 'ground') return undefined;
  const group = groupsIn(round).find((g) => g.includes(target.id));
  // Only an attack from outside the group: a wall never stands between engaged foes (a shadow
  // clone's blow is its maker's, `standsFor`).
  if (!group || group.includes(attacker.id) || group.includes(standsFor(attacker))) {
    return undefined;
  }
  for (const id of group) {
    const mate = id === target.id ? undefined : fighterIn(round, id);
    const raising = mate?.side === target.side ? raisedBy(round, mate, swap) : undefined;
    if (raising) return raising;
  }
  return undefined;
}

/**
 * A teammate's wall taking a hit meant for the target, or null when none stands over them: escaped
 * when it holds or is spent taking the hit, not when the attack breaks it.
 */
export function walledOff(round: Round, swap: Swap): Swapped | null {
  const target = fighterIn(round, swap.target.id) ?? swap.target;
  const raising = wallOver(round, { ...swap, target });
  if (!raising) return null;
  const { maker, card } = raising;
  const cast = {
    m: maker,
    t: target,
    a: swap.attacker,
    what: swap.what,
    wall: card.technique.name,
  };
  return raised(round, raising, (moment, wall) =>
    told(moment, wall === 'weak' ? BREAKS : SHELTERS, cast),
  );
}
