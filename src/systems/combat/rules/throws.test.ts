import type { CombatAttributes, CombatTechnique } from '../contract';
import { techniqueDamage } from './damage';
import { conditionResist } from './avoidance';
import { resistChance } from './defence';
import { readingOf } from './tags';
import { driveWith, isThrownSteel, techniqueThrowPower, throwPower } from './throws';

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
    // A needle flicked up close is still thrown steel.
    const needle = { ...shuriken, name: 'Senbon Needles', reach: ['close', 'mid'] } as const;
    expect(isThrownSteel(needle)).toBe(true);
    // A kick "thrown with the whole body" is a blow; a body loaded on a hip, a grapple.
    const kick = { ...shuriken, name: 'Dynamic Entry', description: 'A flying kick thrown.' };
    expect(isThrownSteel({ ...kick, reach: ['close', 'mid'] })).toBe(false);
    const hip = { ...shuriken, name: 'Hip Throw', description: 'Load them onto your hip.' };
    expect(isThrownSteel(hip)).toBe(false);
  });

  it('never reads a body art as thrown from a guess: what is thrown has to be said', () => {
    // Out of reach up close and said nothing of: the art's guess is "thrown", and that is not enough.
    const spin = { ...shuriken, name: 'Fang', description: 'Spins blind at the target.' };
    expect(readingOf(spin).sure).toBe(false);
    expect(readingOf(spin).tags.delivery[0]).toBe('thrown');
    expect(isThrownSteel(spin)).toBe(false);
  });

  it('takes hold by the throw too: a thrown daze is resisted against the throw, not the art', () => {
    const dart = { ...shuriken, effects: [{ verb: 'daze', power: 8 }] } as const;
    const use = { technique: dart, effect: { verb: 'daze', power: 8 } } as const;
    const master = even(10, { taijutsu: 30, strength: 30 });
    const marksman = even(10, { kenjutsu: 30, perception: 30 });
    expect(conditionResist(master, even(10), use)).toBe(conditionResist(even(10), even(10), use));
    expect(conditionResist(marksman, even(10), use)).toBeLessThan(
      conditionResist(even(10), even(10), use),
    );
    expect(resistChance(master, even(10), dart)).toBe(resistChance(even(10), even(10), dart));
    // Its aim (what the avoid roll and a hold-off read) is the throw.
    expect(driveWith(marksman, use)).toBe(techniqueThrowPower(marksman));
  });

  it('a throwing class never held lets half the weapon art through', () => {
    const art = even(10, { kenjutsu: 20, perception: 0 });
    const strange = { ...art, gear: { mastery: {} } };
    const known = { ...art, gear: { mastery: { throwing: 1 } } };
    expect(techniqueThrowPower(strange)).toBeCloseTo(techniqueThrowPower(known) / 2);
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
