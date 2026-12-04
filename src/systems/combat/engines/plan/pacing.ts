import { chakraTaken } from './effort';
import { lastDitch } from '../../rules/trumps';
import { playable, slotted, type Card } from './cards';
import { RANGE_BANDS } from '../../rules/range';
import { fighterModel } from './fighterModel';
import { readsInTheMoment } from './judgement';
import type { PlanFighter } from './state';

/**
 * Chakra pacing: a fighter with judgement keeps enough chakra for their finisher and won't spend
 * below it on anything else, unless they are in their last ditch. The player paces by their own
 * plan; a dull mind spends as it pleases. Pacing never shuts a fighter out of their arts: the
 * finisher is one they can still cast from what they hold, and the reserve is never more than
 * the tank could hold beside the card they would play.
 */

/**
 * A fighter's finisher: of the wounding techniques their model ranks by what each does
 * (`fighterModel.ts`), the first their plan could play now. Chakra kept for one that is never
 * slotted, waits on a step not open or a partner not there, or is out of reach of what they
 * hold, is chakra wasted: the next best is kept for instead.
 */
function finisherOf(self: PlanFighter) {
  const slots = new Set(
    RANGE_BANDS.flatMap((band) => slotted(self, band)).flatMap((c) =>
      c.kind === 'jutsu' ? [c.technique.id] : [],
    ),
  );
  const id = fighterModel(self).finishers.find((ranked) => {
    const technique = self.techniques.find((t) => t.id === ranked);
    return slots.has(ranked) && technique && playable(self, { kind: 'jutsu', technique });
  });
  return self.techniques.find((t) => t.id === id);
}

/** Whether playing this card would spend the chakra a paced fighter keeps for their finisher. */
export function spendsReserve(self: PlanFighter, card: Card): boolean {
  if (self.isPlayer || card.kind !== 'jutsu' || !readsInTheMoment(self) || lastDitch(self)) {
    return false;
  }
  const finisher = finisherOf(self);
  if (!finisher || finisher.id === card.technique.id) return false;
  // Breath and chakra are kept apart: a body move never eats into the finisher's chakra.
  const spends = chakraTaken(self, card.technique);
  const keeps = chakraTaken(self, finisher);
  if (spends <= 0 || keeps <= 0) return false;
  // No more than a full tank holds beside this card: a dear art is never locked out for good.
  const reserve = Math.min(keeps, self.maxChakra - spends);
  return self.chakra - spends < reserve;
}
