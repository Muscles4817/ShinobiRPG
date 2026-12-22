import type { HeldPlan, Objective } from './mind/shape';
import type { Reason } from './reasonShape';
import type { DecisionSource, Why } from './whys';

/**
 * Why a fighter chose what they chose: the decision log (`docs/design/combat-ai-plan.md` Part
 * 13, step 1). Every way a card is picked says which rule picked it (`whys.ts`) and what it
 * weighed (`reasonShape.ts`), so a fight can be read back move by move and a new planner has
 * today's reasons to beat. The reasons are written by the rule as it chose, or read by the log
 * from the very round the choice was made in, so they can't drift from what was done. Shapes
 * only (and the names they draw on), so the fight state can hold them. A fight keeps them only
 * when its setup asks (`CombatSetup.trace`); the story never reads them.
 */

export * from './whys';
export * from './reasonShape';

/** How likely each card on offer was, when the pick was weighted. */
export interface Odds {
  readonly card: string;
  readonly share: number;
}

/** One line of the decision log. */
export interface Decision {
  /** The exchange (`PlanState.round`). */
  readonly round: number;
  /** A foe's telegraph between exchanges, anyone's turn within one, or a change between rounds. */
  readonly phase: 'announce' | 'turn' | 'between';
  readonly fighterId: string;
  /** Whether it came from their plan or their instinct (`planAdherence` decides for a foe). */
  readonly source: DecisionSource;
  readonly why: Why;
  readonly card: string;
  readonly targetId?: string;
  readonly odds?: readonly Odds[];
  /** What the choice weighed, never empty: at least the rule that chose it. */
  readonly reasons: readonly Reason[];
  /** The objective they held as they chose (`mind/objectives.ts`, in shadow). */
  readonly objective?: Objective;
}

/** A foe's announcement for the next exchange, and the rule that chose it (`intent.ts`). */
export interface Announcement {
  readonly card: string;
  /** Whom a thinking fighter's look chose to go for with it (`mind/planner/`). */
  readonly target?: string;
  readonly why: Why;
  readonly odds?: readonly Odds[];
  /** The plan a thinking foe now holds (`mind/planner/`); kept on the fighter. */
  readonly planned?: HeldPlan;
  /** What the rule that chose it weighed, when the fight is traced. */
  readonly reasons?: readonly Reason[];
}
