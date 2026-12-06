import { settledDelivery } from './settledDelivery';

describe('how structure settles a delivery', () => {
  it('reads bodies, a field, a spin, the user alone and a blade art', () => {
    const art = 'ninjutsu' as const;
    expect(settledDelivery({ discipline: art, effects: [{ verb: 'clone', power: 1 }] })).toBe(
      'body',
    );
    const mist = { verb: 'field' as const, power: 0, field: 'mist' as const };
    expect(settledDelivery({ discipline: art, effects: [mist] })).toBe('field');
    const spin = { verb: 'substitute' as const, power: 1, spins: true as const };
    expect(settledDelivery({ discipline: art, effects: [spin] })).toBe('burst');
    expect(settledDelivery({ discipline: art, effects: [{ verb: 'heal', power: 1 }] })).toBe(
      'self',
    );
    const cut = [{ verb: 'damage' as const, power: 1 }];
    expect(settledDelivery({ discipline: 'kenjutsu', effects: cut })).toBe('weapon');
  });

  it('leaves anything else to be written', () => {
    const blow = [{ verb: 'damage' as const, power: 1 }];
    expect(settledDelivery({ discipline: 'ninjutsu', effects: blow })).toBeNull();
    const mixed = [{ verb: 'clone' as const, power: 1 }, ...blow];
    expect(settledDelivery({ discipline: 'genjutsu', effects: mixed })).toBeNull();
  });
});
