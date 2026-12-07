import { DISCIPLINES } from '@/systems/techniques';

import { eachMirrorAboutEven } from './content';

/** The content bench's mirrors (`contentBench.test.ts`), every other specialty from the second. */
describe('a fresh character against an AI copy of themself', () => {
  eachMirrorAboutEven(DISCIPLINES.filter((_, i) => i % 2 === 1));
});
