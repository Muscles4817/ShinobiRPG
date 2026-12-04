import { issuedWeapon, type CarriedKit } from '@/content';
import {
  shapeOf,
  type CombatantSetup,
  type CombatGear,
  type CombatItem,
  type CombatTechnique,
} from '@/systems/combat';
import type { NeededWeapon } from '@/systems/techniques';

import type { GameContext } from './context';
import { armouryOf, arsenalGear, weaponOf } from './gear';

/**
 * What a fighter known by their kit carries into a fight (`CarriedKit`): the gear named, at the
 * mastery written for it, and a full pouch of the tools named, every fight. A person's arsenal
 * and a foe read it alike. Every fighter the game sets up goes in armed (`armedFor`): gear is
 * always known in a fight, so someone whose techniques need a weapon they don't carry is handed
 * the pack's plain one, and someone who needs none goes in with what they carry, or empty hands.
 */

/** Tools by id and count as the fight carries them. */
export function pouchFrom(tools: Readonly<Record<string, number>>, ctx: GameContext): CombatItem[] {
  return Object.entries(tools).flatMap(([id, count]) => {
    const def = ctx.content.tools.get(id);
    return def && count > 0 ? [{ id, name: def.name, effect: def.effect, count }] : [];
  });
}

/** The weapon their techniques ask for most, among those they need. */
function mostNeeded(techniques: readonly Pick<CombatTechnique, 'needs'>[]): NeededWeapon | null {
  const counts = new Map<NeededWeapon, number>();
  for (const t of techniques) {
    const needed = t.needs?.weapon;
    if (needed) counts.set(needed, (counts.get(needed) ?? 0) + 1);
  }
  return [...counts].sort((a, b) => b[1] - a[1])[0]?.[0] ?? null;
}

/**
 * A fighter's gear as they go into a fight: what they carry, and in an empty hand the pack's
 * plain weapon of the kind their techniques need most (`issuedWeapon`), as the academy issues a
 * graduate a blade. A weapon already in hand is theirs to keep, whatever it is.
 */
export function armedFor(
  gear: CombatGear | undefined,
  techniques: readonly Pick<CombatTechnique, 'needs'>[],
  ctx: GameContext,
): CombatGear {
  const carried = gear ?? {};
  const needed = mostNeeded(techniques);
  if (carried.held !== undefined || needed === null) return carried;
  const held = weaponOf(issuedWeapon(armouryOf(ctx.content), needed));
  return held && shapeOf(held) === needed ? { ...carried, held } : carried;
}

/** A fighter's setup with their gear made known: armed for their techniques. */
export function armed<S extends Pick<CombatantSetup, 'gear' | 'techniques'>>(
  setup: S,
  ctx: GameContext,
): S & { readonly gear: CombatGear } {
  return { ...setup, gear: armedFor(setup.gear, setup.techniques, ctx) };
}

export function carriedInto(
  carries: CarriedKit | undefined,
  techniques: readonly Pick<CombatTechnique, 'needs'>[],
  ctx: GameContext,
): Pick<CombatantSetup, 'gear' | 'items'> {
  const { gearIds, tools, weaponMastery } = carries ?? {};
  const mastery = weaponMastery ? { mastery: weaponMastery } : {};
  const named = gearIds ? { ...arsenalGear(gearIds, ctx), ...mastery } : undefined;
  return {
    gear: armedFor(named, techniques, ctx),
    ...(tools ? { items: pouchFrom(tools, ctx) } : {}),
  };
}
