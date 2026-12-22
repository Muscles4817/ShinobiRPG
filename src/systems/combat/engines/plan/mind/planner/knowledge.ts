import { alive } from '../../../../rules/body';
import { seesTheHidden } from '../../../../rules/eyes';
import type { PlanFighter, PlanState } from '../../state';

/**
 * The knowledge contest (`docs/design/combat-ai-plan.md` Part 2b), the parts a look ahead can
 * see: sight (a body hidden from every opponent can't be aimed at, and strikes unseen) and the
 * kit (each card a side shows, `PlanState.seen`, is one its opponents now know and plan
 * against). The mind's part, habits read, waits for the guess at the opponent.
 */

/** A body hidden from every opponent: a turn or so it can't be aimed at. */
const HIDDEN_WORTH = 12;
/** A card shown: one more the other side knows. Small, so a card worth playing is played. */
const SHOWN_WORTH = 2;

function unseen(state: PlanState, f: PlanFighter): boolean {
  if (!f.hidden || !alive(f)) return false;
  return !state.fighters.some((o) => o.side !== f.side && alive(o) && seesTheHidden(o));
}

function sideKnowledge(state: PlanState, enemy: boolean): number {
  const side = state.fighters.filter((f) => (f.side === 'enemy') === enemy);
  const hidden = side.filter((f) => unseen(state, f)).length;
  const shown = side.reduce((n, f) => n + (state.seen[f.id]?.length ?? 0), 0);
  return HIDDEN_WORTH * hidden - SHOWN_WORTH * shown;
}

/** What one side gained in knowledge from `start` to `end`, in health. */
export function knowledgeGained(start: PlanState, end: PlanState, enemy: boolean): number {
  return sideKnowledge(end, enemy) - sideKnowledge(start, enemy);
}
