import type { RangeBand } from './sides';

/** How far two fighters on opposite sides stand from each other. */
export interface CombatPair {
  readonly a: string;
  readonly b: string;
  readonly band: RangeBand;
}

/**
 * Who stands how far from whom, for engines that keep a distance per pair (Plan & Watch): every
 * pair across the sides still standing, and the groups pressed together in close quarters (each
 * a list of fighter ids, `plan/groups.ts`), so a screen can draw the field from any fighter's
 * place.
 */
export interface CombatSpacing {
  readonly pairs: readonly CombatPair[];
  readonly groups: readonly (readonly string[])[];
}
