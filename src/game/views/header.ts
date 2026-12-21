import type { BackdropId } from '@/content';
import { RANK_LABELS } from '@/systems/standing';
import { formatDate, slotName, type TimeSlot } from '@/systems/time';
import type { EffectLine } from '@/systems/modifiers';
import {
  hungerLevel,
  hungerOf,
  maxChakra,
  MAX_HEALTH,
  METER_MAX,
  type HungerLevel,
} from '@/systems/vitals';

import type { GameContext } from '../context';
import { currentLocation } from '../ops';
import { hungerEffect, hungerLines } from '../hunger';
import { atHomeVillage } from '../homeVillage';
import type { GameState } from '../state';
import { chakraBody } from '../hives/hive';

export interface Meter {
  readonly label: string;
  readonly value: number;
  readonly max: number;
  /** For meters that are bad when full (hunger): how worried to look. */
  readonly level?: HungerLevel;
}

/** What hunger is doing to you right now; null when you're satisfied. */
export interface HungerNote {
  readonly label: string;
  readonly level: HungerLevel;
  readonly effects: readonly EffectLine[];
}

/** Everything the top of a screen shows: who, where, when, and how you're doing. */
export interface HeaderView {
  readonly name: string;
  readonly rank: string;
  readonly ryo: number;
  readonly date: string;
  readonly slot: TimeSlot;
  readonly slotIndex: number;
  readonly location: string;
  readonly epithet: string;
  readonly backdrop: BackdropId;
  /** True when the character is away from the village they live in. */
  readonly visiting: boolean;
  readonly meters: readonly Meter[];
  readonly warnings: readonly string[];
  readonly hunger: HungerNote | null;
}

/** Where a fight scene happens: the place's name, and its backdrop and sky. */
export interface FightPlace {
  readonly where: string;
  readonly backdrop: BackdropId;
  readonly slot: TimeSlot;
}

export function fightPlace(state: GameState, ctx: GameContext): FightPlace {
  const location = currentLocation(state, ctx);
  return { where: location.name, backdrop: location.backdrop, slot: slotName(state.time) };
}

export function headerView(state: GameState, ctx: GameContext): HeaderView {
  const { vitals } = state.character;
  const location = currentLocation(state, ctx);
  const warnings: string[] = [];
  if (vitals.health < MAX_HEALTH * 0.3) warnings.push('Badly hurt');
  const level = hungerLevel(vitals);
  if (vitals.energy < 20) warnings.push('Exhausted');
  return {
    name: state.character.name,
    rank: RANK_LABELS[state.standing.rank],
    ryo: state.wallet.ryo,
    date: formatDate(state.time),
    slot: slotName(state.time),
    slotIndex: state.time.slot,
    location: location.name,
    epithet: location.epithet,
    backdrop: location.backdrop,
    visiting: !atHomeVillage(state, ctx),
    meters: [
      { label: 'Health', value: Math.round(vitals.health), max: MAX_HEALTH },
      { label: 'Chakra', value: Math.round(vitals.chakra), max: maxChakra(chakraBody(state)) },
      { label: 'Energy', value: Math.round(vitals.energy), max: METER_MAX },
      { label: 'Hunger', value: Math.round(hungerOf(vitals)), max: METER_MAX, level },
    ],
    warnings,
    hunger:
      level === 'satisfied'
        ? null
        : { label: hungerEffect(vitals).label, level, effects: hungerLines(vitals) },
  };
}
