import { findCard, isOffence, needsAim } from '../../cards';
import { cardAim, finisherTargets } from '../../finishers';
import { targetsFor } from '../../gate';
import { takesPlace } from '../../groups';
import { asRound, byIntent } from '../../intent';
import { readsInTheMoment } from '../../judgement';
import { inSight, opponentsOf } from '../../senses';
import type { CardId, PlanFighter, PlanState } from '../../state';
import { bestTarget } from '../../targeting';

/**
 * Whom the look tries each card against besides the foe the fighter would go for anyway
 * (`search.ts`): every other foe in sight it could reach with it. The foe it would go for anyway
 * (`cardAim`, as the engine picks) is the card's line with no target, played as the fighter
 * would play it. Never a shadow clone on its own: which body is the maker is for the engine to
 * settle as the attack lands (`shadows.ts`), so the look can't learn it by trying each. Only a
 * fighter who announces its card can be steered at someone (`forward.ts`).
 */
export function otherTargets(state: PlanState, self: PlanFighter): (id: CardId) => string[] {
  if (!byIntent(self)) return () => [];
  const round = asRound(state);
  const seen = opponentsOf(state.fighters, self).filter((f) => inSight(self, f));
  const sizedUp = readsInTheMoment(self) ? bestTarget(self, seen) : undefined;
  return (id) => {
    const card = findCard(self, id);
    if (!card || !needsAim(card) || !isOffence(card)) return [];
    const reachable = targetsFor(round, self, card, finisherTargets(card, seen)).filter(takesPlace);
    if (reachable.length < 2) return [];
    const anyway = cardAim(card, sizedUp, seen);
    return reachable.filter((f) => f !== anyway).map((f) => f.id);
  };
}
