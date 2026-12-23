import type { RangeBand } from '../../contract';
import type { TraceReason } from './traceShape';
import type { ReadyKind, Why } from './whys';

/**
 * What a choice weighed: compact numbers and ids, never prose, so a traced bout stays cheap to
 * keep. Each reason is written by the rule that weighed it, as it weighed it (`crowding.ts`,
 * `rethink.ts`, `mind/planner/think.ts`), or, for a plan's slots, read by the log from the very
 * round the pick was made in (`decisionLog.ts`).
 */

/** What one option came to (a worth, a score), rounded. */
export interface Valued {
  readonly card: string;
  readonly v: number;
}

/** One slot as a pick looked at it: played, or why it passed (`slotTrace.ts`). */
export interface SlotSeen {
  readonly card: string;
  readonly verdict: 'played' | TraceReason;
}

/** The rule alone: nothing else was weighed (an instinct, a teammate's hold, an announcement kept). */
export interface RuleReason {
  readonly k: 'rule';
  readonly why: Why;
  readonly card?: string;
}

/** A plan's slots at the distance it stood at, top first, down to the one that played. */
export interface SlotsReason {
  readonly k: 'slots';
  readonly band: RangeBand;
  readonly slots: readonly SlotSeen[];
}

/**
 * A thinker's look ahead (`mind/planner/`): the best it found and what it was worth, what it would
 * have done anyway and what that was worth, and how many plans it played out.
 */
export interface PlannerReason {
  readonly k: 'planner';
  readonly best: string;
  readonly bestV: number;
  readonly usual?: string;
  readonly usualV?: number;
  readonly tried: number;
}

/**
 * A cast weighed against a crowder (`crowding.ts`): who, the chance its seals come apart as
 * the caster reckons it, each card's worth after its own risk, and what a step back for room
 * was worth.
 */
export interface CrowdReason {
  readonly k: 'crowd';
  readonly foe: string;
  readonly risk: number;
  readonly options: readonly Valued[];
  readonly room: number;
}

/**
 * A slot passed over to keep chakra for a finisher (`pacing.ts`): the chakra in hand, the
 * finisher it is kept for and the reserve held back for it.
 */
export interface SavingReason {
  readonly k: 'saving';
  readonly card: string;
  readonly chakra: number;
  readonly finisher: string;
  readonly reserve: number;
}

/** How the log names keeping nothing, as a decision's `card` and a rethink's scores do. */
export const NOTHING_KEPT = 'none';

/**
 * Between rounds, what a fighter keeps ready at a distance changed (`rethink.ts`): its defence,
 * or what a thinker holds foes off with. Every candidate scored.
 */
export interface ReadyReason {
  readonly k: ReadyKind;
  readonly band: RangeBand;
  readonly from: string | null;
  readonly scores: readonly Valued[];
}

export type Reason =
  RuleReason | SlotsReason | PlannerReason | CrowdReason | SavingReason | ReadyReason;

/** A value as the log keeps it: two places are plenty to read a choice by. */
export function rounded(v: number): number {
  return Math.round(v * 100) / 100;
}
