import type { RangeBand } from '../../contract';
import { cardId } from './cards';
import { reactionAt, withReaction } from './readiness';
import type { CardId, PlanFighter } from './state';
import type { ReadyKind } from './whys';
import { holdOffAt, withHoldOff } from './zoning';

/**
 * What a fighter keeps ready at each distance, kind by kind: its defence (`readiness.ts`) and
 * what it holds foes off with (`zoning.ts`). One reader and one writer for each, so a look that
 * tries them (`mind/planner/readying.ts`) and the rethink that keeps its pick (`rethink.ts`) read
 * and write them alike.
 */

export interface ReadyAccess {
  /** What it keeps at this distance now; `null`: nothing. */
  readonly kept: (self: PlanFighter, band: RangeBand) => CardId | null;
  /** The fighter keeping `id` there instead, the others as they are. */
  readonly keep: (self: PlanFighter, band: RangeBand, id: CardId | null) => PlanFighter;
}

const idOf = (card: Parameters<typeof cardId>[0] | null) => (card ? cardId(card) : null);

export const READY: Readonly<Record<ReadyKind, ReadyAccess>> = {
  defence: { kept: (self, band) => idOf(reactionAt(self, band)), keep: withReaction },
  holdOff: { kept: (self, band) => idOf(holdOffAt(self, band)), keep: withHoldOff },
};
