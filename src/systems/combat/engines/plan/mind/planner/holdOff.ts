import { cardId } from '../../cards';
import type { DefencePick } from '../../rethink';
import type { PlanFighter, PlanState } from '../../state';
import { holdOffAt, holdOffChoices, NO_HOLD_OFF } from '../../zoning';
import { HOLD_OFF_LOOK_SHARE } from './ladder';
import { looked, type Readiness } from './readying';

/**
 * What a thinking fighter holds foes off with between rounds, played out (`readying.ts`): at each
 * distance, holding off with nothing and with everything that could (`zoning.ts`). Nothing is a
 * real choice for every fighter, a brawler's too: firing spends the holder's turn, so the look
 * weighs that against what the shot stops.
 */
const HOLD_OFFS: Readiness = {
  share: HOLD_OFF_LOOK_SHARE,
  options: (self, band) => {
    const choices = holdOffChoices(self, band).map(cardId);
    return choices.length > 0 ? [null, ...choices] : [];
  },
  kept: (self, band) => {
    const card = holdOffAt(self, band);
    return card ? cardId(card) : null;
  },
  keep: (self, band, id) => ({
    ...self,
    holdOff: { ...(self.holdOff ?? NO_HOLD_OFF), [band]: id },
  }),
  bare: 0,
};

/** Every distance's hold-off, played out within the exchanges it may spend. */
export function holdOffsLooked(opening: PlanState, real: PlanFighter): DefencePick[] {
  return looked(opening, real, HOLD_OFFS);
}
