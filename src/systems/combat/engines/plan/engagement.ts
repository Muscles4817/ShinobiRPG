import type { Rng } from '@/core';

import { alive } from '../../rules/body';
import { tell } from '../../rules/telling';
import { isPinned } from '../../rules/verbs';
import { strike } from './arms';
import { isFootwork, isOffence, type Card } from './cards';
import { isDazed } from './daze';
import { facing } from './distance';
import { groupsOf, type Group } from './groups';
import { inSight, type Turn } from './senses';
import type { Engagement } from './exchangeShape';
import { fighterIn, say, type PlanFighter, type Round } from './state';
import { turnGoesOn } from './turnGoesOn';

/**
 * Engagements and turning your back (`docs/design/engagement-groups-plan.md`, stage 2). Inside a
 * group each fighter is engaged with the foes they trade blows with: whoever they stepped in on,
 * attacked, or were attacked by there. A fighter in a group turns their back when they leave it
 * or attack someone outside their engagements; then each foe engaged with them who isn't busy
 * may land the basic close blow on them, free (no slot, no turn). The foe they face as they draw
 * back isn't turned from, so one on one nothing changes. A foe is busy while a teammate of the
 * turner is engaged with them too, or once they have been attacked this exchange (covering fire).
 */

/** The chance an engaged foe who isn't busy lands a blow on someone turning their back. */
export const FREE_STRIKE_CHANCE = 0.5;

const TURNS_BACK = '{a} turn{a.s} {a.their} back on {b}, who strike{b.s} at the opening.';

/** Whether two fighters stand in one group. */
function within(groups: readonly Group[], a: string, b: string): boolean {
  return groups.some((g) => g.includes(a) && g.includes(b));
}

/** The foes a fighter is engaged with: in their group, and trading blows with them. */
export function engagedWith(round: Round, id: string): string[] {
  const groups = groupsOf(round);
  return (round.engaged ?? []).flatMap(([a, b]) => {
    const other = a === id ? b : b === id ? a : null;
    return other !== null && within(groups, id, other) ? [other] : [];
  });
}

/** Whether this card turns its player's back on their engagements. */
function turnsBack(round: Round, { actor, target }: Turn, card: Card, engaged: readonly string[]) {
  const inGroup = (id: string) => within(groupsOf(round), actor.id, id);
  if (card.kind === 'step') {
    return card.direction === 'back' || (target !== undefined && !inGroup(target.id));
  }
  if (isFootwork(card)) return target === undefined || !inGroup(target.id);
  return isOffence(card) && target !== undefined && !engaged.includes(target.id);
}

/** A foe the turner's side keeps busy: engaged with one of them too, or under attack already. */
function busy(round: Round, turner: PlanFighter, foe: PlanFighter): boolean {
  if (round.harried?.includes(foe.id)) return true;
  const mates = engagedWith(round, foe.id).filter((id) => id !== turner.id);
  return mates.some((id) => fighterIn(round, id)?.side === turner.side);
}

function canStrike(round: Round, foe: PlanFighter | undefined, turner: PlanFighter) {
  if (!foe || !alive(foe) || isDazed(foe) || isPinned(foe) || !inSight(foe, turner)) return false;
  return !busy(round, turner, foe);
}

/** One engaged foe's chance at the turner's back. */
function freeStrike(round: Round, striker: PlanFighter, turnerId: string, rng: Rng): Round {
  if (!rng.chance(FREE_STRIKE_CHANCE)) return round;
  const turner = fighterIn(round, turnerId);
  if (!turner || !alive(turner)) return round;
  const told = say(round, tell(TURNS_BACK, { a: turner, b: striker }));
  return strike(told, { actor: striker, target: turner, rng }, false);
}

/** The free strikes a card draws from the foes its player turns their back on. */
export function turningBack(round: Round, turn: Turn, card: Card): Round {
  const { actor } = turn;
  const engaged = engagedWith(round, actor.id);
  if (engaged.length === 0 || !turnsBack(round, turn, card, engaged)) return round;
  const faced = (turn.target ?? facing(round, actor))?.id;
  const strikers = engaged
    .filter((id) => id !== faced)
    .map((id) => fighterIn(round, id))
    .filter((f): f is PlanFighter => canStrike(round, f, actor));
  return strikers.reduce((r, f) => freeStrike(r, f, actor.id, turn.rng), round);
}

/** Whether a card engages its player with its target: going in on them, or attacking them. */
function engages(card: Card): boolean {
  return isOffence(card) || isFootwork(card);
}

/**
 * The engagements after a turn: the pair it joined, if its player and target now stand in one
 * group; every pair no longer in one group let go; and whom it attacked, busy for the exchange.
 */
export function engagedAfter(round: Round, { actor, target }: Turn, card: Card): Round {
  const groups = groupsOf(round);
  const kept = (round.engaged ?? []).filter(([a, b]) => within(groups, a, b));
  const fresh =
    target !== undefined &&
    engages(card) &&
    within(groups, actor.id, target.id) &&
    !kept.some(
      ([a, b]) => (a === actor.id && b === target.id) || (b === actor.id && a === target.id),
    );
  const engaged: Engagement[] = fresh ? [...kept, [actor.id, target.id]] : kept;
  const attacked = isOffence(card) && target ? [...(round.harried ?? []), target.id] : null;
  const { engaged: _old, ...rest } = round;
  return {
    ...rest,
    ...(engaged.length > 0 ? { engaged } : {}),
    ...(attacked ? { harried: attacked } : {}),
  };
}

/**
 * A turn played in a group: the free strikes its card draws first, then the card (unless they
 * fell to them), then the engagements it leaves.
 */
export function inTheGroup(
  round: Round,
  turn: Turn,
  card: Card,
  play: (round: Round, turn: Turn) => Round,
): Round {
  const turned = turningBack(round, turn, card);
  const actor = fighterIn(turned, turn.actor.id);
  if (!actor || !turnGoesOn(turned, actor.id)) return engagedAfter(turned, turn, card);
  return engagedAfter(play(turned, { ...turn, actor }), turn, card);
}
