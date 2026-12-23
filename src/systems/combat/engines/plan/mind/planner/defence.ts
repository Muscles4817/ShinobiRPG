import { cardId } from '../../cards';
import { defenceOptions, reactionAt, withReaction } from '../../readiness';
import type { DefencePick } from '../../rethink';
import type { PlanFighter, PlanState } from '../../state';
import { DEFENCE_LOOK_SHARE } from './ladder';
import { looked, type Readiness } from './readying';

/**
 * A thinking fighter's defences between rounds, played out (`readying.ts`): at each distance,
 * every defence it could keep. A defence must be kept, so with none kept the best is, whatever it
 * scores (`bare`).
 */
const DEFENCES: Readiness = {
  share: DEFENCE_LOOK_SHARE,
  options: (self, band) => defenceOptions(self, band).map(cardId),
  kept: (self, band) => {
    const card = reactionAt(self, band);
    return card ? cardId(card) : null;
  },
  keep: (self, band, id) => (id === null ? self : withReaction(self, band, id)),
  bare: -Infinity,
};

/** Every distance's defence, played out within the exchanges it may spend. */
export function defencesLooked(opening: PlanState, real: PlanFighter): DefencePick[] {
  return looked(opening, real, DEFENCES);
}
