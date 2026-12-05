import { contextForPack } from '@/game/context';
import { isThrownSteel } from '@/systems/combat/rules/throws';

/**
 * Every technique the fights read as steel thrown by hand (`rules/throws.ts`: its damage, aim and
 * hold go by the throw, not the art it is filed under), pinned so a new technique that joins or
 * leaves the list is seen in review. A body thrown (a hip throw) or a blow thrown (a kick) is
 * never on it. Each says so in its written tags: thrown steel is data, never a reading of words
 * or a guess from the art.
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
      const thrown = techniques.filter((t) => isThrownSteel(t));
      expect(thrown.map((t) => t.id)).toEqual(ids);
      // Written by hand, not read: the one place a test looks at `tags` itself.
      const unwritten = thrown.filter((t) => t.tags?.delivery?.[0] !== 'thrown');
      expect(unwritten.map((t) => t.id)).toEqual([]);
    });
  }
});
