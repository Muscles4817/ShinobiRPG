import { glanced } from './search';

/** The shortlist's one estimate (`search.ts`): every playable card glanced at one exchange ahead. */

describe('the shortlist', () => {
  const worth: Record<string, number> = { strike: 3, gather: 9, 'step-back': 5, 'jutsu:jab': 1 };
  const glance = (id: string) => worth[id] ?? 0;

  it('puts any kind of move first by what the glance finds, not attacks first', () => {
    const order = glanced(['strike', 'jutsu:jab', 'step-back', 'gather'], 20, glance);
    expect(order).toEqual(['gather', 'step-back', 'strike', 'jutsu:jab']);
  });

  it('spends at most half the budget glancing, and keeps the rest in order after', () => {
    const order = glanced(['strike', 'jutsu:jab', 'step-back', 'gather'], 4, glance);
    expect(order).toEqual(['strike', 'jutsu:jab', 'step-back', 'gather']);
  });
});
