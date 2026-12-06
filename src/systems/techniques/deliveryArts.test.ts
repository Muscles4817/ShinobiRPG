import { deliveriesFor, deliverySuitsArt } from './deliveryArts';

describe('which ways of reaching suit an art', () => {
  it('keeps an illusion to the eyes, the ears and the senses, beside what verbs settle', () => {
    expect(deliveriesFor('genjutsu')).toEqual([
      'eye-contact',
      'sound',
      'senses',
      'field',
      'body',
      'self',
    ]);
  });

  it('lets only an illusion meet the eyes', () => {
    expect(deliverySuitsArt('ninjutsu', 'eye-contact')).toBe(false);
    expect(deliverySuitsArt('taijutsu', 'eye-contact')).toBe(false);
    expect(deliverySuitsArt('genjutsu', 'eye-contact')).toBe(true);
  });

  it('catches or runs at a body only in taijutsu and ninjutsu', () => {
    expect(deliverySuitsArt('taijutsu', 'grapple')).toBe(true);
    expect(deliverySuitsArt('ninjutsu', 'charge')).toBe(true);
    expect(deliverySuitsArt('fuuinjutsu', 'grapple')).toBe(false);
    expect(deliverySuitsArt('kenjutsu', 'charge')).toBe(false);
  });

  it('reaches with a weapon in hand only in a blade art', () => {
    expect(deliverySuitsArt('kenjutsu', 'weapon')).toBe(true);
    expect(deliverySuitsArt('taijutsu', 'weapon')).toBe(false);
    expect(deliverySuitsArt('ninjutsu', 'weapon')).toBe(false);
  });

  it('lets a body art throw steel, as it is written', () => {
    expect(deliverySuitsArt('taijutsu', 'thrown')).toBe(true);
  });
});
