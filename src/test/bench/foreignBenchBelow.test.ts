import { eachTooMuchAScaleBelow } from './bestiaryFights';
import { FOREIGN_SHINOBI } from './foreignShinobi';

/** A foreign chūnin or jōnin, rogue or not, is too much for fighters a scale below. */
describe('foreign shinobi, against fighters a scale below', () => {
  eachTooMuchAScaleBelow(FOREIGN_SHINOBI);
});
