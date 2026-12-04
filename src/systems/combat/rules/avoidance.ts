import { clamp, logistic } from '@/core';
import type { Accuracy, AreaSize, Discipline } from '@/systems/techniques';

import type { CombatAttributes } from '../contract';
import { evadeFocus, EVADE_MAX, EVADE_STANCE } from './commitment';
import { paceLeft } from './pace';
import { gapRatio } from './damage';
import { accuracyScale, SLIP_MAX, slipChance } from './defence';
import { driveWith } from './throws';
import { AREA_RULES, resistOf, type EffectUse } from './verbs';

/**
 * Whether an attack reaches its target, and whether a condition then takes hold
 * (`docs/design/hittability-plan.md`). Every attack, a technique or a plain blow, meets one
 * avoid roll:
 *  - Read: the defender's eyes and wits (perception, intellect) against the attacker's speed and
 *    skill. A technique's hand signs give it away more than a blow does (`READ_EXPONENT`).
 *  - Avoid: the defender's avoid rating against how fast the attack arrives (the attacker's
 *    speed for a blow, their skill in the art for a technique). Speed (with perception) avoids
 *    most things; a genjutsu is avoided by noticing it (willpower, with perception), never by
 *    stepping aside.
 *  - Stance: everyone slips some; a ready Dodge slips much more (`STANCE`), and a committed
 *    Evade far more again, up to more than anyone else can (`commitment.ts`), as much on the
 *    dangerous attack as the defender's read lets them save it for.
 *  - Pace: an attacker far faster than the defender's rating outpaces them (`pace.ts`).
 *  - Shape: accuracy (`slipChance`) and an area's size (wide is hard to get clear of, vast
 *    impossible).
 * A hit that lands is not yet a hold: each condition it brings (a pin, a daze, a seal…) rolls
 * against the stat its verb names (`conditionResist`), and damage is a reduction, never a roll.
 * Like damage, every rating is a gap, so it works the same at every grade.
 */

/** Avoid chance between equals, before stance and shape, is half of this. */
const AVOID_TOP = 0.6;
/** How sharply avoiding follows the gap between avoid rating and the attack's arrival. */
const AVOID_STEEPNESS = 2;
/** What a stance makes of the base: a technique telegraphs more than a blow, a Dodge slips more. */
const STANCE: Readonly<Record<AttackForm, { readonly dodging: number; readonly open: number }>> = {
  technique: { dodging: 1.4, open: 1 },
  blow: { dodging: 0.7, open: 0.15 },
};
/** How strongly a read bends the odds: hand signs are read more easily than a fist. */
const READ_EXPONENT: Readonly<Record<AttackForm, number>> = { technique: 0.4, blow: 0.2 };
/** A read never makes slipping less likely than this share, nor more than this many times. */
const READ_MIN = 0.75;
const READ_MAX = 1.6;
/** However sharp the defender, some attacks still land: the same ceiling as a slip's. */
export const AVOID_MAX = SLIP_MAX;
/**
 * Eyes that see movement before it comes (`foresight`, an eye uncovered) slip up to this much of
 * what comes at them, and this much committed to Evade: still never all of it.
 */
export const SEEING_AVOID_MAX = 0.85;
export const SEEING_EVADE_MAX = 0.95;
/**
 * Such eyes see a blow coming soon enough to meet one this much faster before it outpaces them
 * (`pace.ts`): past that, the body still can't keep up.
 */
export const SEEING_PACE = 1.25;
/** A condition fails to take hold of an equal half this often, and never more often than this. */
const CONDITION_TOP = 0.25;
const CONDITION_FLOOR = 0.1;
const CONDITION_STEEPNESS = 2.5;

/** A technique (hand signs, a stance, a tell) or a plain blow or throw. */
export type AttackForm = 'technique' | 'blow';

interface Rated {
  readonly attributes: CombatAttributes;
}

/**
 * How a defender slips an attack of this art: speed for most, noticing it for genjutsu, with
 * their own chakra control fighting it off beside their will (Part 13c).
 */
export function avoidRating({ attributes: a }: Rated, discipline?: Discipline): number {
  if (discipline === 'genjutsu') {
    return a.willpower * 0.45 + a.chakraControl * 0.25 + a.perception * 0.3;
  }
  return a.speed * 0.7 + a.perception * 0.3;
}

/** How well someone reads what's coming: eyes and wits. */
export function readRating({ attributes: a }: Rated): number {
  return (a.perception + a.intellect) / 2;
}

/** What an attack's read is measured against: the attacker's speed and their skill behind it. */
export function tellRating({ attributes: a }: Rated, skill: number): number {
  return (a.speed + skill) / 2;
}

/** How much a read bends the odds of slipping (1 between equals). */
export function readScale(read: number, tell: number, form: AttackForm): number {
  return clamp(gapRatio(read, tell) ** READ_EXPONENT[form], READ_MIN, READ_MAX);
}

/** One attack meeting one defender: everything the avoid roll weighs. */
export interface AvoidRoll {
  readonly form: AttackForm;
  /** The defender's avoid rating (`avoidRating`). */
  readonly rating: number;
  /** How fast it arrives: the attacker's speed (a blow) or skill in the art (a technique). */
  readonly arrival: number;
  /** The read's multiplier (`readScale`, with familiarity and foresight on top). */
  readonly read: number;
  /** A Dodge is the defender's ready defence. */
  readonly dodging: boolean;
  /** How much a ready Dodge's stance counts against this attack, by its weight (absent: fully). */
  readonly dodgeScale?: number;
  /** The defender committed to Evade this turn (`commitment.ts`). */
  readonly evading?: boolean;
  /** Share of the defender's health it would take: an evader who reads it saves Evade for it. */
  readonly threat?: number;
  /** The attacker's speed behind a body's attack, which may outpace the defender (`pace.ts`). */
  readonly paceSpeed?: number;
  /** Flat chance on top (a swift kit). */
  readonly bonus?: number;
  readonly accuracy?: Accuracy;
  readonly areaSize?: AreaSize;
  /** The defender's eyes see it coming (`foresight`): a perfect read for Evade, a higher ceiling. */
  readonly seesAll?: boolean;
}

/** The terms of one avoid roll before any ceiling: the slip, the area's share, what pace leaves. */
function avoidTerms(roll: AvoidRoll) {
  const gap = Math.log(gapRatio(roll.rating, roll.arrival));
  const base = AVOID_TOP * logistic(gap * AVOID_STEEPNESS);
  const evading = roll.evading === true;
  const seesAll = roll.seesAll === true;
  // Eyes that see it coming read every attack clearly: Evade goes where it matters.
  const focusRead = seesAll ? Infinity : roll.read;
  const lift = evading ? EVADE_STANCE[roll.form] * evadeFocus(focusRead, roll.threat) : 0;
  const dodge = roll.dodging ? STANCE[roll.form].dodging * (roll.dodgeScale ?? 1) : 0;
  const stance = (roll.dodging ? dodge : STANCE[roll.form].open) + lift;
  const area = roll.areaSize ? AREA_RULES[roll.areaSize].dodge : 1;
  const chance = base * stance * roll.read + (roll.bonus ?? 0);
  const keepsUp = roll.rating * (seesAll ? SEEING_PACE : 1);
  const pace = roll.paceSpeed === undefined ? 1 : paceLeft(roll.paceSpeed, keepsUp);
  return { chance, area, pace, ceiling: avoidCeiling(evading, seesAll) };
}

/** The chance an attack doesn't reach its target at all. */
export function avoidChance(roll: AvoidRoll): number {
  const { chance, area, pace, ceiling } = avoidTerms(roll);
  return Math.min(ceiling, slipChance(chance, roll.accuracy)) * area * pace;
}

/**
 * How strongly everything in the roll pulls towards a slip, before the ceilings that cap a
 * chance: for telling which part decided it, since at the cap taking one away changes nothing.
 */
export function avoidStrength(roll: AvoidRoll): number {
  const { chance, area, pace } = avoidTerms(roll);
  return chance * accuracyScale(roll.accuracy) * area * pace;
}

/**
 * The most of what comes at them a defender can slip: more for one committed to it, and more
 * again for eyes that see it coming.
 */
export function avoidCeiling(evading: boolean, seesAll = false): number {
  if (seesAll) return evading ? SEEING_EVADE_MAX : SEEING_AVOID_MAX;
  return evading ? EVADE_MAX : AVOID_MAX;
}

/** The chance a condition that reached its target fails to take hold, by its verb's resist. */
export function conditionResist(attacker: Rated, defender: Rated, use: EffectUse): number {
  const resist = resistOf(defender, use);
  if (resist <= 0) return 0;
  const gap = Math.log(gapRatio(resist, driveWith(attacker, use)));
  return clamp(CONDITION_TOP * logistic(gap * CONDITION_STEEPNESS), CONDITION_FLOOR, CONDITION_TOP);
}
