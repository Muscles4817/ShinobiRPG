import type { Rng } from '@/core';

import { tell } from '../../rules/telling';
import { strike } from './arms';
import { canCrowd } from './closeQuarters';
import { isFootwork, isOffence, type Card } from './cards';
import { facing, pairKey } from './distance';
import { groupsOf, type Group } from './groups';
import type { Turn } from './senses';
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

/** The one a pair names besides `id`, if it names `id` at all. */
function partnerOf([a, b]: Engagement, id: string): string | undefined {
  if (a === id) return b;
  return b === id ? a : undefined;
}

/** The foes a fighter is engaged with: in their group, and trading blows with them. */
function engagedIn(round: Round, groups: readonly Group[], id: string): string[] {
  return (round.engaged ?? []).flatMap((pair) => {
    const other = partnerOf(pair, id);
    return other !== undefined && within(groups, id, other) ? [other] : [];
  });
}

/** The foes a fighter is engaged with (`engagedIn`, the groups read from the round). */
export function engagedWith(round: Round, id: string): string[] {
  return round.engaged?.length ? engagedIn(round, groupsOf(round), id) : [];
}

/** A turn read for turning its back: the round, its groups, and whom its player is engaged with. */
interface Reading {
  readonly round: Round;
  readonly groups: readonly Group[];
  readonly engaged: readonly string[];
}

/** Whether this card turns its player's back on their engagements. */
function turnsBack({ groups, engaged }: Reading, { actor, target }: Turn, card: Card): boolean {
  const inGroup = (id: string) => within(groups, actor.id, id);
  if (card.kind === 'step') {
    return card.direction === 'back' || (target !== undefined && !inGroup(target.id));
  }
  if (isFootwork(card)) return target === undefined || !inGroup(target.id);
  return isOffence(card) && target !== undefined && !engaged.includes(target.id);
}

/** A foe the turner's side keeps busy: engaged with one of them too, or under attack already. */
function busy({ round, groups }: Reading, turner: PlanFighter, foe: PlanFighter): boolean {
  if (round.harried?.includes(foe.id)) return true;
  const mates = engagedIn(round, groups, foe.id).filter((id) => id !== turner.id);
  return mates.some((id) => fighterIn(round, id)?.side === turner.side);
}

/** One engaged foe's chance at the turner's back. */
function freeStrike(round: Round, striker: PlanFighter, turnerId: string, rng: Rng): Round {
  if (!rng.chance(FREE_STRIKE_CHANCE)) return round;
  const turner = fighterIn(round, turnerId);
  if (!turner || !turnGoesOn(round, turnerId)) return round;
  const told = say(round, tell(TURNS_BACK, { a: turner, b: striker }));
  return strike(told, { actor: striker, target: turner, rng }, false);
}

/** The free strikes a card draws from the foes its player turns their back on. */
export function turningBack(round: Round, turn: Turn, card: Card): Round {
  if (!round.engaged?.length) return round;
  const { actor } = turn;
  const groups = groupsOf(round);
  const reading = { round, groups, engaged: engagedIn(round, groups, actor.id) };
  if (reading.engaged.length === 0 || !turnsBack(reading, turn, card)) return round;
  const faced = (turn.target ?? facing(round, actor))?.id;
  const strikers = reading.engaged
    .filter((id) => id !== faced)
    .map((id) => fighterIn(round, id))
    .filter((f): f is PlanFighter => !!f && canCrowd(f, actor) && !busy(reading, actor, f));
  return strikers.reduce((r, f) => freeStrike(r, f, actor.id, turn.rng), round);
}

/** Whether a card engages its player with its target: going in on them, or attacking them. */
function engages(card: Card): boolean {
  return isOffence(card) || isFootwork(card);
}

/** The pairs still standing in one group, and the one a turn joins if it does. */
function engagementsAfter(round: Round, { actor, target }: Turn, card: Card): Engagement[] {
  const groups = groupsOf(round);
  const kept = (round.engaged ?? []).filter(([a, b]) => within(groups, a, b));
  if (!target || !engages(card) || !within(groups, actor.id, target.id)) return kept;
  const key = pairKey(actor.id, target.id);
  return kept.some(([a, b]) => pairKey(a, b) === key) ? kept : [...kept, [actor.id, target.id]];
}

/**
 * The engagements after a turn: the pair it joined, if its player and target now stand in one
 * group, and every pair no longer in one group let go. Read at the end of the turn, so whatever
 * moved anyone in it has had its say.
 */
export function engagedAfter(round: Round, turn: Turn, card: Card): Round {
  if (!round.engaged?.length && !(turn.target && engages(card))) return round;
  const engaged = engagementsAfter(round, turn, card);
  const { engaged: _old, ...rest } = round;
  return engaged.length > 0 ? { ...rest, engaged } : rest;
}

/** Whom a card attacks, marked busy for the rest of the exchange as it is played. */
function harriedBy(round: Round, { target }: Turn, card: Card): Round {
  const harried = round.harried ?? [];
  if (!target || !isOffence(card) || harried.includes(target.id)) return round;
  return { ...round, harried: [...harried, target.id] };
}

/**
 * A turn's card, played past the free strikes it draws (`turningBack`), unless its player fell
 * to them; whom it attacks is marked busy as it goes.
 */
export function pastFreeStrikes(
  round: Round,
  turn: Turn,
  card: Card,
  play: (round: Round, turn: Turn) => Round,
): Round {
  const turned = turningBack(round, turn, card);
  const actor = fighterIn(turned, turn.actor.id);
  if (!actor || !turnGoesOn(turned, actor.id)) return turned;
  return play(harriedBy(turned, turn, card), { ...turn, actor });
}
