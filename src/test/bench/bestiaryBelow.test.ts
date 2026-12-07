import { BESTIARY } from './bestiaryCast';
import { eachTooMuchAScaleBelow } from './bestiaryFights';

describe('the bestiary, each deadly or elite foe against fighters a scale below', () => {
  eachTooMuchAScaleBelow(BESTIARY);
});
