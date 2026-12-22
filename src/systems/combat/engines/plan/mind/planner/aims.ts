import { findCard, isOffence, needsAim } from '../../cards';
import { finisherTargets } from '../../finishers';
import { targetsFor } from '../../gate';
import { asRound } from '../../intent';
import { readsInTheMoment } from '../../judgement';
import { inSight, opponentsOf } from '../../senses';
import type { CardId, PlanFighter, PlanState } from '../../state';
import { bestTarget } from '../../targeting';

/**
 * Whom the look tries a card against besides the foe the fighter would go for anyway (`search.ts`):
 * every other foe in sight it could reach with it. The foe it would go for anyway is the card's
 * line with no aim, played as the fighter would play it. Never a shadow clone on its own: which
 * body is the maker is for the engine to settle as the attack lands (`shadows.ts`), so the look
 * can't learn it by trying each.
 */
export function otherAims(state: PlanState, self: PlanFighter, id: CardId): string[] {
  const card = findCard(self, id);
  if (!card || !needsAim(card) || !isOffence(card)) return [];
  const seen = opponentsOf(state.fighters, self).filter((f) => inSight(self, f));
  const reachable = targetsFor(asRound(state), self, card, finisherTargets(card, seen)).filter(
    (f) => f.shadowOf === undefined,
  );
  if (reachable.length < 2) return [];
  const anyway = readsInTheMoment(self) ? bestTarget(self, seen) : undefined;
  return reachable.filter((f) => f.id !== anyway?.id).map((f) => f.id);
}
