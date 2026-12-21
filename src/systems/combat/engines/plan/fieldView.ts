import type { CombatPair, CombatSpacing } from '../../fieldContract';
import { alive } from '../../rules/body';
import { distanceBetween } from './distance';
import { groupsOf } from './groups';
import type { PlanState } from './state';

/**
 * The field as a screen draws it (`CombatView.spacing`): every pair across the sides still
 * standing at its distance, and the groups pressed together, read from the same distances the
 * fight is played by (`distance.ts`, `groups.ts`), so what is drawn is what is fought.
 */
export function fieldView(plan: PlanState): CombatSpacing {
  const standing = plan.fighters.filter(alive);
  const pairs: CombatPair[] = standing.flatMap((a) =>
    standing
      .filter((b) => a.side === 'player' && b.side !== a.side)
      .map((b) => ({ a: a.id, b: b.id, band: distanceBetween(plan, a.id, b.id) })),
  );
  return { pairs, groups: groupsOf(plan).map((g) => [...g]) };
}
