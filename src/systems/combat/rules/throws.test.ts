import type { CombatAttributes, CombatTechnique } from '../contract';
import { techniqueDamage } from './damage';
import { conditionResist } from './avoidance';
import { resistChance } from './defence';
import { readingOf } from './tags';
import { isThrownSteel, techniqueThrowPower, throwPower } from './throws';
import { driveOf } from './verbs';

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

/** A body technique out of reach up close that says nothing of how it reaches. */
const unsaid: CombatTechnique = {
  id: 'shuriken-jutsu',
  name: 'Shuriken Jutsu',
  discipline: 'taijutsu',
  reach: ['mid', 'far'],
  effects: [{ verb: 'damage', power: 8 }],
  chakraCost: 3,
  rank: 'E',
};
/** Steel thrown by hand, filed under taijutsu as the academy teaches it, and written so. */
const shuriken: CombatTechnique = { ...unsaid, tags: { delivery: ['thrown'] } };
const shot = { technique: shuriken, effect: { verb: 'damage', power: 8 } } as const;
const hit = (attacker: ReturnType<typeof even>) => techniqueDamage(attacker, even(10), shot, 0.5);

describe('thrown steel', () => {
  it('reads a thrown body technique as a throw, and a grapple, a moulded or an elemental one not', () => {
    expect(isThrownSteel(shuriken)).toBe(true);
    // A shoulder throw is up close: a grapple, never something thrown, as its tags say.
    const shoulder = { ...shuriken, name: 'Shoulder Throw', reach: ['close'] } as const;
    expect(isThrownSteel({ ...shoulder, tags: { delivery: ['grapple'] } })).toBe(false);
    expect(isThrownSteel({ ...shuriken, moulded: true })).toBe(false);
    expect(isThrownSteel({ ...shuriken, element: 'wind' })).toBe(false);
    expect(isThrownSteel({ ...shuriken, discipline: 'ninjutsu' })).toBe(false);
    // A needle flicked up close is still thrown steel.
    const needle = { ...shuriken, name: 'Senbon Needles', reach: ['close', 'mid'] } as const;
    expect(isThrownSteel(needle)).toBe(true);
    // Words alone never make a body art thrown steel: it is written, never read.
    const hurled = { ...unsaid, name: 'Senbon Needles', description: 'Hurled.' };
    expect(isThrownSteel(hurled)).toBe(false);
    // A kick "thrown with the whole body" is a blow, as its tags say; a body loaded on a hip, a
    // grapple.
    const kick = { ...shuriken, name: 'Dynamic Entry', description: 'A flying kick thrown.' };
    const written = { ...kick, reach: ['close', 'mid'], tags: { delivery: ['strike'] } } as const;
    expect(isThrownSteel(written)).toBe(false);
    const hip = { ...unsaid, name: 'Hip Throw', description: 'Load them onto your hip.' };
    expect(isThrownSteel(hip)).toBe(false);
  });

  it('reads what its tags say, and a delivery written by hand decides', () => {
    // Said nothing of, out of reach up close: the art's guess is "thrown", but a guess never
    // makes thrown steel (content writes it on every one, `content/thrownSteel.test.ts`).
    const spin = { ...unsaid, name: 'Fang', description: 'Spins blind at the target.' };
    expect(readingOf(spin).sure).toBe(false);
    expect(readingOf(spin).tags.delivery[0]).toBe('thrown');
    expect(isThrownSteel(spin)).toBe(false);
    expect(isThrownSteel({ ...spin, tags: { delivery: ['strike'] } })).toBe(false);
    expect(isThrownSteel({ ...spin, tags: { delivery: ['thrown'] } })).toBe(true);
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
    // Its aim (what the avoid roll and a hold-off read) is the throw: the art it is driven by.
    expect(driveOf(marksman, use)).toBe(techniqueThrowPower(marksman));
  });

  it('is never sharpened by a focus for the art it is filed under', () => {
    const marksman = even(10, { kenjutsu: 30, perception: 30 });
    const charm = { name: 'Charm', rank: 'C', boosts: { discipline: 'taijutsu' } } as const;
    const focused = { ...marksman, gear: { focus: charm } };
    expect(driveOf(focused, shot)).toBe(driveOf(marksman, shot));
    expect(driveOf(focused, shot)).toBe(techniqueThrowPower(marksman));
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
