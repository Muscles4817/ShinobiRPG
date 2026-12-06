import { DELIVERIES_OFFERED, offersDelivery } from './deliveryArts';

describe('which ways of reaching may be written for an art', () => {
  it('keeps an illusion to the eyes, the ears and the senses, or bodies', () => {
    expect(DELIVERIES_OFFERED.genjutsu).toEqual(['eye-contact', 'sound', 'senses', 'body']);
  });

  it('lets only an illusion meet the eyes', () => {
    expect(offersDelivery('ninjutsu', 'eye-contact')).toBe(false);
    expect(offersDelivery('taijutsu', 'eye-contact')).toBe(false);
    expect(offersDelivery('genjutsu', 'eye-contact')).toBe(true);
  });

  it('catches or runs at a body only in taijutsu and ninjutsu', () => {
    expect(offersDelivery('taijutsu', 'grapple')).toBe(true);
    expect(offersDelivery('ninjutsu', 'charge')).toBe(true);
    expect(offersDelivery('fuuinjutsu', 'grapple')).toBe(false);
    expect(offersDelivery('kenjutsu', 'charge')).toBe(false);
  });

  it('never writes what only structure gives: a weapon, a field, the user alone', () => {
    for (const art of ['taijutsu', 'ninjutsu', 'genjutsu', 'kenjutsu', 'fuuinjutsu'] as const) {
      expect(offersDelivery(art, 'weapon')).toBe(false);
      expect(offersDelivery(art, 'field')).toBe(false);
      expect(offersDelivery(art, 'self')).toBe(false);
    }
  });

  it('lets a body art throw steel, and anyone bring bodies, as it is written', () => {
    expect(offersDelivery('taijutsu', 'thrown')).toBe(true);
    expect(offersDelivery('ninjutsu', 'body')).toBe(true);
  });
});
