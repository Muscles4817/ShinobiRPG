import type { TechniqueDef } from '@/systems/techniques';

import { ORIGINAL_PACK } from './packs/original';
import { validateTags } from './validateTags';

/**
 * How a technique reaches is declared, never read from its words: settled by its structure (its
 * verbs, or kenjutsu's weapon) or written by hand, and suited to its art.
 */

function withTechnique(id: string, change: (t: TechniqueDef) => TechniqueDef): TechniqueDef[] {
  return ORIGINAL_PACK.techniques.map((t) => (t.id === id ? change(t) : t));
}

function problemsWith(id: string, change: (t: TechniqueDef) => TechniqueDef): string[] {
  return validateTags({ ...ORIGINAL_PACK, techniques: withTechnique(id, change) });
}

describe('technique tags in a pack', () => {
  it('accepts the pack as written', () => {
    expect(validateTags(ORIGINAL_PACK)).toEqual([]);
  });

  it('refuses a technique that leaves how it reaches to a guess from its art', () => {
    const problems = problemsWith('palm-strike', ({ tags: _written, ...t }) => t);
    expect(problems).toEqual([
      'technique "palm-strike" doesn\'t say how it reaches (write its tags.delivery)',
    ]);
  });

  it('never needs it written where the structure settles it', () => {
    const blade = ORIGINAL_PACK.techniques.find((t) => t.discipline === 'kenjutsu' && !t.tags);
    expect(blade).toBeDefined();
  });

  it('refuses a way of reaching that the art never has', () => {
    const eyes = problemsWith('palm-strike', (t) => ({
      ...t,
      tags: { delivery: ['eye-contact'] },
    }));
    expect(eyes).toEqual(['technique "palm-strike" reaches as eye-contact, unsuited to its art']);
  });

  it('refuses a written way that only structure gives', () => {
    const own = problemsWith('palm-strike', (t) => ({ ...t, tags: { delivery: ['self'] } }));
    expect(own).toEqual(['technique "palm-strike" reaches as self, unsuited to its art']);
  });
});
