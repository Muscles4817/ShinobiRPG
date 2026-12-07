import { BESTIARY } from './bestiaryCast';
import { eachAFightAtItsOwnScale } from './bestiaryFights';

describe('the bestiary, each foe at the grade its danger means', () => {
  eachAFightAtItsOwnScale(BESTIARY);
});
