/** The small types every part of the contract shares: the two sides, the distances, a cost. */

/** The two sides of a fight: the player's and their foes'. */
export type CombatSide = 'player' | 'enemy';

/** How far apart the two sides stand. Engines decide what each band allows. */
export type RangeBand = 'close' | 'mid' | 'far';

/** Which pool a technique draws on. */
export type EffortPool = 'chakra' | 'breath';

/** What a move costs, and from which pool. */
export interface Effort {
  readonly pool: EffortPool;
  readonly amount: number;
}
