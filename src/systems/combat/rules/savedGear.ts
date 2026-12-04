import type { NeededWeapon } from '@/systems/techniques';

import type { CombatTechnique } from '../contract';
import type { CombatGear, CombatWeapon } from '../gearContract';

/**
 * Gear for a body saved mid-fight before gear was always known. Such a body has no `gear`, and
 * the engine it was saved under let every technique through whatever was in its hand. Loaded
 * now, it is handed a plain weapon of the kind its techniques need (the first they name), so it
 * keeps the arts it was fighting with; one that needs none goes on with empty hands.
 */

const PLAIN_WEAPONS: Readonly<Record<NeededWeapon, CombatWeapon>> = {
  blade: { name: 'Plain blade', weaponClass: 'light-blade', rank: 'D' },
  knuckles: { name: 'Plain knuckles', weaponClass: 'knuckles', rank: 'D' },
};

export function savedGear(body: {
  readonly gear?: CombatGear;
  readonly techniques: readonly Pick<CombatTechnique, 'needs'>[];
}): CombatGear {
  if (body.gear) return body.gear;
  const needed = body.techniques.map((t) => t.needs?.weapon).find((w) => w !== undefined);
  return needed ? { held: PLAIN_WEAPONS[needed] } : {};
}
