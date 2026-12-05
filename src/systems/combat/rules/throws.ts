import type { Discipline } from '@/systems/techniques';

import type { CombatAttributes, CombatTechnique } from '../contract';
import {
  HELD_SHAPES,
  shapeOf,
  type CombatGear,
  type CombatWeapon,
  type WeaponClass,
} from '../gearContract';
import { plainBodyArt } from './bodyArts';
import { weaponArt } from './mastery';
import { readingOf } from './tags/tags';

/**
 * Throws, in every fight style: the kunai card, a volley, and a technique that is steel thrown
 * by hand (Shuriken Jutsu). A throw is the weapon art at the mastery of what is thrown, aimed by
 * perception, whichever art a technique is filed under: a taijutsu master is no marksman for it.
 */

interface Armed {
  readonly attributes: CombatAttributes;
  readonly gear?: CombatGear;
}

/** Share of a throw's power that is aim (perception); the rest is the weapon art. */
const THROW_AIM_SHARE = 0.4;

/** Power behind a throw: the weapon art at the throw's mastery, aimed by perception. */
export function throwPower(f: Armed, weaponClass: WeaponClass): number {
  const art = weaponArt(f, weaponClass);
  return art * (1 - THROW_AIM_SHARE) + f.attributes.perception * THROW_AIM_SHARE;
}

/** The steel a fighter throws, when they carry some that isn't held in the hand. */
export function thrownWeapon(f: Armed): CombatWeapon | null {
  const thrown = f.gear?.thrown;
  return thrown && !HELD_SHAPES.includes(shapeOf(thrown)) ? thrown : null;
}

/**
 * Steel thrown by hand: a technique whose tags say, surely, it is thrown (`readingOf`: written by
 * hand on every such technique, `content/thrownSteel.test.ts`, since a body art is never read as
 * thrown from its words and a guess from its art never counts), of a body art with nothing moulded
 * into it (no element, no chakra worked in). A needle flicked up close is thrown steel too; a body
 * thrown is a grapple, and a thrown jutsu of chakra is driven by its art like any other. Read on
 * every hit, so each technique is read once.
 */
export function isThrownSteel(t: CombatTechnique): boolean {
  const known = THROWN.get(t);
  if (known !== undefined) return known;
  const reading = plainBodyArt(t) ? readingOf(t) : null;
  const thrown = reading !== null && reading.sure && reading.tags.delivery[0] === 'thrown';
  THROWN.set(t, thrown);
  return thrown;
}

/** Techniques are never changed once made, so each is read once. */
const THROWN = new WeakMap<CombatTechnique, boolean>();

/**
 * The art behind a technique: the throw for steel thrown by hand (`isThrownSteel`), whatever art
 * it is filed under, else that art. What drives it, what a focus sharpens, the body behind its
 * power and the pace it arrives at all key on this.
 */
export function artBehind(t: CombatTechnique): Discipline | 'throw' {
  return isThrownSteel(t) ? 'throw' : t.discipline;
}

/** The power a thrown technique goes with: a throw of whatever steel the thrower carries. */
export function techniqueThrowPower(f: Armed): number {
  return throwPower(f, thrownWeapon(f)?.weaponClass ?? 'throwing');
}
