import { cardId } from '../../cards';
import { holdOffChoices } from '../../zoning';
import { HOLD_OFF_LOOK_SHARE } from './ladder';
import type { Readiness } from './readying';

/**
 * What a thinking fighter holds foes off with between rounds, played out (`readying.ts`): at each
 * distance, holding off with nothing and with everything that could (`zoning.ts`). Nothing is a
 * real choice for every fighter, a brawler's too: firing spends the holder's turn, so the look
 * weighs that against what the shot stops.
 */
export const HOLD_OFFS: Readiness = {
  kind: 'holdOff',
  share: HOLD_OFF_LOOK_SHARE,
  options: (self, band) => {
    const choices = holdOffChoices(self, band).map(cardId);
    return choices.length > 0 ? [null, ...choices] : [];
  },
  bare: 0,
};
