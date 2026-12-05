import type { RangeBand } from '../../contract';

/**
 * The ways of keeping trying to get where a fighter fights (`keepTrying.ts`), kept apart so the
 * fighter's shape (`planningShape.ts`) can name them without importing the rules.
 */

export const KEEP_TRYING = ['odds', 'always', 'clear'] as const;
export type KeepTrying = (typeof KEEP_TRYING)[number];

/** Exchanges in a round. */
export const ROUND_EXCHANGES = 4;

/**
 * Tries for where they fight lost one after another without moving, the distance they stood at
 * losing them and where they were making for (`keepTrying.ts`): kept until the fight moves them,
 * and read as none once they make for somewhere else.
 */
export interface LostSteps {
  readonly count: number;
  readonly at: RangeBand;
  readonly goal: RangeBand;
}
