import { cardId } from '../../cards';
import { defenceOptions } from '../../readiness';
import { DEFENCE_LOOK_SHARE } from './ladder';
import type { Readiness } from './readying';

/**
 * A thinking fighter's defences between rounds, played out (`readying.ts`): at each distance,
 * every defence it could keep. A defence must be kept, so with none kept the best is, whatever it
 * scores (`bare`).
 */
export const DEFENCES: Readiness = {
  kind: 'defence',
  share: DEFENCE_LOOK_SHARE,
  options: (self, band) => defenceOptions(self, band).map(cardId),
  bare: -Infinity,
};
