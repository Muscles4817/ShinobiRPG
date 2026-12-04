import type { CombatAttributes, CombatTechnique } from '../contract';
import { techniqueDamage } from './damage';
import { isThrownSteel, throwPower } from './throws';

/** A thrown technique is a throw, whatever art it is filed under. */

const STATS = [
  'strength',
  'speed',
  'stamina',
  'chakraControl',
  'intellect',
  'perception',
  'willpower',
  'taijutsu',
  'ninjutsu',
  'genjutsu',
  'kenjutsu',
  'fuuinjutsu',
] as const;

function even(value: number, over: Partial<CombatAttributes> = {}) {
  const attributes = Object.fromEntries(STATS.map((id) => [id, value])) as CombatAttributes;
  return { attributes: { ...attributes, ...over } };
}

/** Steel thrown by hand, filed under taijutsu as the academy teaches it. */
const shuriken: CombatTechnique = {
  id: 'shuriken-jutsu',
  name: 'Shuriken Jutsu',
  description: 'A practised flick of the wrist. Every academy student learns it first.',
  discipline: 'taijutsu',
  reach: ['mid', 'far'],
  effects: [{ verb: 'damage', power: 8 }],
  chakraCost: 3,
  rank: 'E',
};
const shot = { technique: shuriken, effect: { verb: 'damage', power: 8 } } as const;
const hit = (attacker: ReturnType<typeof even>) => techniqueDamage(attacker, even(10), shot, 0.5);

describe('thrown steel', () => {
  it('reads a thrown body technique as a throw, and a grapple, a moulded or an elemental one not', () => {
    expect(isThrownSteel(shuriken)).toBe(true);
    // A shoulder throw is up close: a grapple, never something thrown.
    expect(isThrownSteel({ ...shuriken, name: 'Shoulder Throw', reach: ['close'] })).toBe(false);
    expect(isThrownSteel({ ...shuriken, moulded: true })).toBe(false);
    expect(isThrownSteel({ ...shuriken, element: 'wind' })).toBe(false);
    expect(isThrownSteel({ ...shuriken, discipline: 'ninjutsu' })).toBe(false);
  });

  it('hits by the throw (the weapon art, aimed by perception), never by the art it is filed under', () => {
    const master = even(10, { taijutsu: 30, strength: 30 });
    // A taijutsu master is no marksman: their shuriken hit as an ordinary thrower's.
    expect(hit(master)).toBe(hit(even(10)));
    // A marksman's do: the weapon art and the eye behind it.
    expect(hit(even(10, { kenjutsu: 20, perception: 20 }))).toBeGreaterThan(hit(even(10)));
    expect(throwPower(even(10, { kenjutsu: 20 }), 'throwing')).toBeGreaterThan(
      throwPower(even(10), 'throwing'),
    );
  });
});
