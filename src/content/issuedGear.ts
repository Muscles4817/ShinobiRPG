import { SHAPE_OF_CLASS, type WeaponShape } from '@/systems/combat';

import type { GearDef } from './items';
import type { LocationDef } from './types';

/**
 * The plain weapon a pack issues: the cheapest D-rank weapon of a shape the start village sells.
 * The academy issues it to a graduate who knows a blade art (`game/gear.ts`), and the game arms
 * anyone who goes into a fight knowing an art of a weapon they don't carry with it
 * (`game/carried.ts`), so no fighter is ever without what their techniques need. Validation
 * holds every pack whose people need one to sell one (`validateMeans.ts`).
 */

/** What the issued weapon is read from: a pack, or a content db's lists. */
export interface Armoury {
  readonly gear: readonly GearDef[];
  readonly locations: readonly LocationDef[];
  readonly startLocationId: string;
}

export function issuedWeapon(armoury: Armoury, shape: WeaponShape): GearDef | null {
  const start = armoury.locations.find((l) => l.id === armoury.startLocationId);
  const sold = (start?.places ?? []).flatMap((p) => (p.kind === 'gear' ? p.gearIds : []));
  const fits = armoury.gear.filter(
    (g) =>
      sold.includes(g.id) &&
      g.kind === 'weapon' &&
      SHAPE_OF_CLASS[g.weaponClass] === shape &&
      g.rank === 'D',
  );
  return [...fits].sort((a, b) => a.cost - b.cost)[0] ?? null;
}
