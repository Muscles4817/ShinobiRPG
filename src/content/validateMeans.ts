import { SHAPE_OF_CLASS } from '@/systems/combat';
import type { NeededWeapon } from '@/systems/techniques';

import { issuedWeapon } from './issuedGear';
import { gearSlot } from './items';
import type { ContentPack } from './types';

/**
 * Every fighter can have what their techniques need in hand (`needs.weapon`): a fight holds
 * everyone to it (`plan/gate.ts`), so a technique no weapon of theirs could work is a technique
 * they never use. A fighter holds one weapon: one named in their kit, else the pack's plain one
 * of the kind their techniques need (`issuedWeapon`, as `game/carried.ts` arms them). So every
 * weapon their techniques need must be that one's kind, and a plain one of it must be sold in the
 * start village when they carry none. Read for people and versus fighters by their arsenal (a sensei's with the signatures they
 * teach), foes
 * by what they carry, and summons and puppets by their own techniques.
 */

/** A fighter as the check reads them: their techniques and the gear they name. */
interface Armed {
  readonly who: string;
  readonly techniqueIds: readonly string[];
  readonly gearIds: readonly string[];
}

function fighters(pack: ContentPack): Armed[] {
  return [
    ...[...pack.people, ...(pack.duelists ?? [])].map((p) => ({
      who: `person "${p.id}"`,
      // A sensei fights beside you with the signatures they teach too (`senseiCombatant`).
      techniqueIds: [
        ...(p.arsenal?.techniqueIds ?? []),
        ...(p.sensei ? (p.teacher?.teaches ?? []) : []),
      ],
      gearIds: p.arsenal?.gearIds ?? [],
    })),
    ...pack.enemies.map((e) => ({
      who: `enemy "${e.id}"`,
      techniqueIds: e.techniqueIds,
      gearIds: e.carries?.gearIds ?? [],
    })),
    ...pack.contracts.flatMap((c) =>
      c.summons.map((s) => ({
        who: `summon "${s.id}"`,
        techniqueIds: s.techniqueIds,
        gearIds: [],
      })),
    ),
    ...(pack.puppets ?? []).map((p) => ({
      who: `puppet "${p.id}"`,
      techniqueIds: p.techniqueIds,
      gearIds: [],
    })),
  ];
}

/** The kind of weapon in their hand as they name it, if any. */
function heldShape(pack: ContentPack, gearIds: readonly string[]) {
  const held = gearIds
    .map((id) => pack.gear.find((g) => g.id === id))
    .find((g) => g !== undefined && gearSlot(g) === 'weapon');
  return held?.kind === 'weapon' ? SHAPE_OF_CLASS[held.weaponClass] : null;
}

function problemsOf(pack: ContentPack, fighter: Armed): string[] {
  const needed = new Set<NeededWeapon>(
    fighter.techniqueIds.flatMap((id) => {
      const weapon = pack.techniques.find((t) => t.id === id)?.needs?.weapon;
      return weapon ? [weapon] : [];
    }),
  );
  if (needed.size === 0) return [];
  const held = heldShape(pack, fighter.gearIds);
  const shapes = [...needed];
  if (held) {
    return shapes
      .filter((shape) => shape !== held)
      .map((shape) => `${fighter.who} holds a ${held} but has techniques that need a ${shape}`);
  }
  if (shapes.length > 1) return [`${fighter.who} needs a ${shapes.join(' and a ')} in one hand`];
  const [shape] = shapes;
  return shape && !issuedWeapon(pack, shape)
    ? [`${fighter.who} needs a ${shape}, and the start village sells no plain one`]
    : [];
}

export function validateMeans(pack: ContentPack): string[] {
  return [
    ...fighters(pack).flatMap((f) => problemsOf(pack, f)),
    ...(issuedWeapon(pack, 'blade') ? [] : ['the start village sells no plain blade to issue']),
  ];
}
