import { contextForPack } from '@/game/context';
import { isHarmful } from '@/systems/combat';

/**
 * An entry (a technique that wounds as it moves its user, a flying kick) names where it lands: the
 * engine reads its landing below the fighter's model (`attacking.ts`), where a move that named
 * nowhere could not ask where its user fights from. A move that only puts its user somewhere (a
 * body flicker, sinking into a wall) may name nowhere and lands where they fight.
 */

const PACKS = ['naruto', 'original'] as const;

describe('entries name where they land', () => {
  it.each(PACKS)('every wounding move in %s names its landing', (pack) => {
    const nameless = contextForPack(pack)!
      .content.techniques.all.filter((t) => isHarmful(t))
      .filter((t) => t.effects.some((e) => e.verb === 'move' && e.to === undefined))
      .map((t) => t.id);
    expect(nameless).toEqual([]);
  });
});
