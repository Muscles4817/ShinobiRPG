import { contextForPack } from '@/game/context';
import { isThrownSteel } from '@/systems/combat/rules/throws';

/**
 * Every technique the fights read as steel thrown by hand (`rules/throws.ts`: its damage, aim and
 * hold go by the throw, not the art it is filed under), pinned so a new technique that joins or
 * leaves the list is seen in review. A body thrown (a hip throw) or a blow thrown (a kick) is
 * never on it.
 */

const THROWN_STEEL: Readonly<Record<string, readonly string[]>> = {
  naruto: [
    'shuriken-jutsu',
    'senbon-needles',
    'shadow-shuriken',
    'shadow-senbon',
    'jellyfish-senbon',
    'false-death-needle',
    'harpoon-throw',
    'hidden-needle-launcher',
  ],
  original: ['moth-needle'],
};

describe('thrown steel in the packs', () => {
  for (const [pack, ids] of Object.entries(THROWN_STEEL)) {
    it(`reads ${pack}'s thrown steel, and nothing else, as thrown`, () => {
      const techniques = contextForPack(pack)!.content.techniques.all;
      expect(techniques.filter((t) => isThrownSteel(t)).map((t) => t.id)).toEqual(ids);
    });
  }
});
