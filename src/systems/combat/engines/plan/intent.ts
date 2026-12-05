import type { Rng } from '@/core';

import type { RangeBand } from '../../contract';
import { alive, targetable } from '../../rules/body';
import { RANGE_LABEL } from '../../rules/range';
import { isTrump } from '../../rules/trumps';
import { hasVerb } from '../../rules/verbs';
import {
  cardId,
  findCard,
  fitsBand,
  isDefenceCard,
  isOffence,
  playable,
  slotted,
  type Card,
  type DefenceCard,
} from './cards';
import { chooseWhy, desperate, type Choice } from './choose';
import type { Announcement } from './whyShape';
import { ownField } from './field';
import { momentIn } from './moment';
import { planAdherence, readsInTheMoment } from './judgement';
import { needed } from './needed';
import { plannedPlay } from './priority';
import { stillPlayed } from './keepTrying';
import { inSight, opponentsOf } from './senses';
import { attacksFrom } from './attacking';
import { cardLabel } from './wording';
import { playerOf, type CardId, type PlanFighter, type PlanState, type Round } from './state';
import { bandOf } from './distance';
import { newKiller } from './survival';

/**
 * Telegraphs, as Deck fights had them: when an exchange ends, each foe settles on the card it
 * plays next and the fight screen shows it, so you slot your cards against what is coming. The
 * foe plays it unless the fight has moved on by its turn (the range changed, chakra or a tool
 * ran out), and then chooses afresh. Insight, or perception at least the foe's, names the
 * jutsu and tools; a hidden foe gives nothing away without insight.
 */

/** Each foe's next card, by fighter id. */
export type Intents = Readonly<Record<string, CardId>>;

export type Table = Pick<
  PlanState,
  'fighters' | 'range' | 'distances' | 'exchange' | 'field' | 'round' | 'reads' | 'foeMark'
>;

/** The table as a round about to be played, for a foe weighing its plan. */
export function asRound(table: Table): Round {
  return {
    number: table.round,
    opening: table.exchange === 0,
    fighters: [...table.fighters],
    range: table.range,
    ...(table.distances ? { distances: table.distances } : {}),
    story: [],
    seen: {},
    intents: {},
    ...(table.reads ? { reads: table.reads } : {}),
    ...(table.foeMark ? { foeMark: table.foeMark } : {}),
    ...(table.field ? { field: table.field } : {}),
  };
}

/** What one foe means to do next exchange, by today's judgement: its plan, or instinct. */
export function intentOf(table: Table, self: PlanFighter, rng: Rng): Announcement {
  // A foe plays its plan in priority order as often as its judgement keeps it to it (its
  // default plan already holds its instincts as slot conditions); otherwise it follows instinct.
  const round = asRound(table);
  const choice = rng.chance(planAdherence(self))
    ? plannedPlay(self, round)
    : instinctNow(table, self, rng);
  return {
    card: cardId(choice.card),
    why: choice.why,
    ...(choice.odds ? { odds: choice.odds } : {}),
  };
}

function instinctNow(table: Table, self: PlanFighter, rng: Rng): Choice {
  const inSight = opponentsOf(table.fighters, self).filter(targetable);
  const foe = inSight.length > 0 ? rng.pick(inSight) : undefined;
  return chooseWhy(self, momentIn(asRound(table), self, foe), rng);
}

/**
 * Whether a fighter plays what it announces rather than a plan of slots: every foe, and anyone
 * who thinks ahead (in a bout only watched, your side thinks too: `withThinking`).
 */
export function byIntent(f: PlanFighter): boolean {
  return f.side === 'enemy' || f.thinks === true;
}

/** What every standing foe means to do next exchange, and why. A dazed foe loses it. */
export function announce(table: Table, rng: Rng): Readonly<Record<string, Announcement>> {
  const planners = table.fighters.filter((f) => byIntent(f) && alive(f) && f.stunned === 0);
  return Object.fromEntries(planners.map((f) => [f.id, intentOf(table, f, rng)]));
}

/** What every standing foe means to do next exchange. */
export function rollIntents(table: Table, rng: Rng): Intents {
  const told = announce(table, rng);
  return Object.fromEntries(Object.entries(told).map(([id, { card }]) => [id, card]));
}

/** The card a fighter announced, if it still makes sense to play it here. */
export function intendedCard(
  actor: PlanFighter,
  intents: Intents,
  band: RangeBand,
): Card | undefined {
  const id = intents[actor.id];
  const card = id === undefined ? null : findCard(actor, id);
  if (!card || !fitsBand(card, band, actor) || !playable(actor, card)) return undefined;
  // Announced before they gave up on getting in from here, a charge is passed over now.
  if (!stillPlayed(actor, card, band)) return undefined;
  if (desperate(actor, band) && !(card.kind === 'jutsu' && isTrump(card.technique))) {
    return undefined;
  }
  return isOffence(card) && !attacksFrom(actor, card, band) ? undefined : card;
}

/**
 * Whether a foe plays what it announced. Not when the exchange has made it pointless (its field
 * already up, no one left hidden to find): it thinks again, as a plan passes over a card it
 * doesn't need. Nor, for a mind that reads the fight, when a foe has just taken the field from
 * it and it could raise its own: it takes it back rather than strike blind.
 */
export function keepsTo(actor: PlanFighter, card: Card, round: Round): boolean {
  if (!needed(actor, card, round)) return false;
  // A killer since it settled on its move: a mind that reads the fight thinks again (`survival.ts`).
  if (newKiller(actor, round)) return false;
  if (!round.field || ownField(round.field, actor) || !readsInTheMoment(actor)) return true;
  const raises = slotted(actor, bandOf(round, actor)).some(
    (c) => c.kind === 'jutsu' && hasVerb(c.technique, 'field') && playable(actor, c),
  );
  return !raises || (card.kind === 'jutsu' && hasVerb(card.technique, 'field'));
}

/**
 * Sharp eyes read a telegraph precisely: with perception at least the foe's, you see which
 * technique they are readying or which tool they reach for. Insight always does.
 */
function readsPrecisely(viewer: PlanFighter, foe: PlanFighter, insight: boolean): boolean {
  return insight || viewer.attributes.perception >= foe.attributes.perception;
}

/** What a defence looks like on its way: a ready one is just a stance, a commitment shows. */
const DEFENDING: Readonly<Record<DefenceCard['kind'], string>> = {
  guard: 'Bracing to defend',
  dodge: 'Bracing to defend',
  counter: 'Bracing to defend',
  evade: 'Getting light on their feet',
  brace: 'Digging in to take it',
};

/** What a dazed foe is about to do: nothing. */
const LOSES_TURN = 'Dazed: loses the next turn';

function telegraph(card: Card, precise: boolean): string {
  if (isDefenceCard(card)) return DEFENDING[card.kind];
  switch (card.kind) {
    case 'strike':
      return 'Coming in to strike';
    case 'throw':
      return 'Reaching for kunai';
    case 'step':
      return card.direction === 'in' ? 'Closing in' : 'Backing off';
    case 'search':
      return 'Searching for you';
    case 'gather':
      return 'Gathering their strength';
    case 'dispel':
      return 'Gathering chakra to break the illusion';
    case 'jutsu':
      if (precise) return `Readying ${card.technique.name}`;
      // A stance shows whatever your eyes: you can see they mean to answer.
      return hasVerb(card.technique, 'counter') ? 'Settling into a stance' : 'Readying a technique';
    case 'item':
      return precise ? `Reaching for a ${card.item.name.toLowerCase()}` : 'Reaching into a pouch';
  }
}

function nextMove(state: PlanState, f: PlanFighter, insight: boolean): string | undefined {
  // A hidden foe gives nothing away to eyes that don't see them.
  if (!inSight(playerOf(state), f)) return undefined;
  // A daze costs them their next turn, whatever they meant to do with it.
  if (f.stunned > 0) return LOSES_TURN;
  const id = state.intents[f.id];
  const card = id === undefined ? null : findCard(f, id);
  return card ? telegraph(card, readsPrecisely(playerOf(state), f, insight)) : undefined;
}

/** The cards you know of: all of them at this distance with insight, else what you've seen. */
function knownCards(state: PlanState, f: PlanFighter, insight: boolean): string | undefined {
  const band = bandOf(state, f);
  const ids = insight ? f.loadout[band].map((s) => s.card) : (state.seen[f.id] ?? []);
  const names = ids.flatMap((id) => {
    const card = findCard(f, id);
    return card ? [cardLabel(card, f)] : [];
  });
  if (names.length === 0) return undefined;
  return `${insight ? `${RANGE_LABEL[band]} cards` : 'Seen'}: ${names.join(', ')}`;
}

function told(state: PlanState, f: PlanFighter): boolean {
  return f.side === 'enemy' && alive(f) && !state.result;
}

/** What the fight screen says a foe is about to do: its next move, and only that. */
export function intentLine(state: PlanState, f: PlanFighter, insight: boolean): string | undefined {
  return told(state, f) ? nextMove(state, f, insight) : undefined;
}

/** The cards you know a foe holds, said apart from its next move (`CombatantView.known`). */
export function knownLine(state: PlanState, f: PlanFighter, insight: boolean): string | undefined {
  return told(state, f) ? knownCards(state, f, insight) : undefined;
}
