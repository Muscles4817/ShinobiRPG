import { eachAFightAtItsOwnScale } from './bestiaryFights';
import { FOREIGN_SHINOBI } from './foreignShinobi';

/** Every foreign shinobi and missing-nin is a fight at the scale its grade means. */
describe('foreign shinobi, each at its own scale', () => {
  eachAFightAtItsOwnScale(FOREIGN_SHINOBI);
});
