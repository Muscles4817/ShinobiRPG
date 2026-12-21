import type { CombatantSetup } from '../../contract';

/**
 * What one exchange keeps while it plays, as a shape only so `Round` can hold it: the elemental
 * hits landed (for clashes and cycles) and the illusions sunk in, by mind and target
 * (`oneNightmare.ts`), who has been attacked (busy, `engagement.ts`), and, carried on from one
 * exchange to the next, who is engaged with whom.
 */

export interface ElementHit {
  readonly targetId: string;
  readonly fighterId: string;
  readonly element: NonNullable<CombatantSetup['nature']>;
}

/** Two foes trading blows in a group, by id (`engagement.ts`). */
export type Engagement = readonly [string, string];

/** Who is trading blows with whom in a group, kept from exchange to exchange. */
export interface Engagements {
  /** Pairs of foes trading blows in a group; a pair no longer in one group is let go. */
  readonly engaged?: readonly Engagement[];
}

export interface ExchangeMarks extends Engagements {
  /** Elemental hits landed this exchange. */
  readonly hits?: readonly ElementHit[];
  /** Illusions sunk in this exchange, as `mind>target`. */
  readonly illusions?: readonly string[];
  /** Who has been attacked this exchange, and so is busy (`engagement.ts`). */
  readonly harried?: readonly string[];
}
