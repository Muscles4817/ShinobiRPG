import { cardId, type Card } from './cards';
import { bandOf, sameSpacing } from './distance';
import { noteLostSteps } from './keepTrying';
import type { PlanFighter, Round } from './state';

/**
 * What a fighter remembers of the turn they just took: the card played and how many turns
 * running (`familiarity.ts` and change-ups read it), and the steps towards where they fight lost
 * running where they stand (`keepTrying.ts`).
 */
export function afterTurn(
  fighter: PlanFighter,
  card: Card,
  { before, after }: { readonly before: Round; readonly after: Round },
): PlanFighter {
  const id = cardId(card);
  const turns = fighter.streak?.card === id ? fighter.streak.turns + 1 : 1;
  const stepped = { band: bandOf(before, fighter), moved: !sameSpacing(before, after) };
  return { ...noteLostSteps(fighter, card, stepped), streak: { card: id, turns } };
}
