import type { CombatTechnique } from '../../contract';
import { readingOf, tagsOf } from './tags';

/**
 * How a technique works: how it reaches settled by its structure or written by hand, and the rest
 * read from that and what it does.
 */

function technique(over: Partial<CombatTechnique> & { description?: string }): CombatTechnique {
  return {
    id: 't',
    name: 'T',
    discipline: 'ninjutsu',
    effects: [{ verb: 'damage', power: 10 }],
    chakraCost: 0,
    ...over,
  };
}

describe('technique tags', () => {
  it('reads a written grapple as asking for a body the user can lift', () => {
    const liger = technique({
      discipline: 'taijutsu',
      tags: { delivery: ['grapple'] },
      effects: [
        { verb: 'damage', power: 28 },
        { verb: 'daze', power: 10 },
      ],
    });
    const tags = tagsOf(liger);
    expect(tags.delivery).toEqual(['grapple']);
    expect(tags.needs).toContain('liftable');
    expect(tags.lands).toEqual(['slammed', 'stunned']);
    expect(tags.catches).toBe('whole');
  });

  it('reads an illusion through the eyes as needing a mind that meets them, with no signs', () => {
    const look = technique({
      discipline: 'genjutsu',
      tags: { delivery: ['eye-contact'] },
      effects: [{ verb: 'daze', power: 14 }],
    });
    const tags = tagsOf(look);
    expect(tags.delivery).toEqual(['eye-contact']);
    expect(tags.needs).toEqual(['mind', 'meets-eyes']);
    expect(tags.lands).toEqual(['frozen']);
    expect(tags.answeredBy).toContain('look-away');
    expect(tags.execution.handSigns).toBe(false);
  });

  it('reads trees from the ground as crushing what they bind, and burnable', () => {
    const forest = technique({
      description: 'Trees burst up and wind round everything in reach.',
      tags: { delivery: ['from-ground'] },
      effects: [
        { verb: 'area', power: 22, size: 'wide' },
        { verb: 'pin', power: 16 },
      ],
    });
    const tags = tagsOf(forest);
    expect(tags.delivery).toEqual(['from-ground']);
    expect(tags.shape).toBe('zone');
    expect(tags.lands).toContain('crushed');
    expect(tags.answeredBy).toEqual(expect.arrayContaining(['burn', 'ally-frees']));
    expect(tags.execution.tell).toBe('loud');
  });

  it('keeps a written blow a point strike, and is sure of it', () => {
    const jab = technique({
      discipline: 'taijutsu',
      reach: ['close'],
      tags: { delivery: ['strike'] },
    });
    const reading = readingOf(jab);
    expect(reading.tags.delivery).toEqual(['strike']);
    expect(reading.tags.catches).toBe('point');
    expect(reading.sure).toBe(true);
  });

  it('falls back on a guess from the art where nothing is written, and says so', () => {
    const jab = readingOf(technique({ discipline: 'taijutsu', reach: ['close'] }));
    expect(jab.tags.delivery).toEqual(['strike']);
    expect(jab.sure).toBe(false);
    const vague = technique({ description: 'Something happens.' });
    expect(readingOf(vague).sure).toBe(false);
  });

  it('never reads how a technique reaches from its words', () => {
    const said = technique({
      discipline: 'genjutsu',
      description: 'One look from the Sharingan, and a song only they can hear.',
    });
    expect(readingOf(said).tags.delivery).toEqual(['senses']);
    expect(readingOf(said).sure).toBe(false);
  });

  it('is sure of a blade art and of what verbs settle, unwritten', () => {
    expect(readingOf(technique({ discipline: 'kenjutsu' }))).toMatchObject({ sure: true });
    expect(readingOf(technique({ discipline: 'kenjutsu' })).tags.delivery).toEqual(['weapon']);
    const mist = technique({ effects: [{ verb: 'field', power: 0, field: 'mist' }] });
    expect(readingOf(mist).tags.delivery).toEqual(['field']);
  });

  it('lets what was written by hand replace an axis, and keeps the rest read', () => {
    const push = technique({
      description: 'Everything in front of him is thrown away.',
      tags: { delivery: ['burst'], shape: 'burst', execution: { recovery: 1 } },
    });
    const reading = readingOf(push);
    expect(reading.tags.delivery).toEqual(['burst']);
    expect(reading.tags.execution.recovery).toBe(1);
    expect(reading.tags.execution.handSigns).toBe(true);
    expect(reading.written).toBe(true);
    expect(reading.sure).toBe(true);
  });

  it('keeps clones and power-ups as bodies and the self, with nothing to land', () => {
    const clone = technique({ effects: [{ verb: 'clone', power: 10 }] });
    const gate = technique({ effects: [{ verb: 'empower', power: 10, boosts: ['speed'] }] });
    expect(tagsOf(clone)).toMatchObject({ delivery: ['body'], shape: 'none', catches: 'none' });
    expect(tagsOf(gate).delivery).toEqual(['self']);
  });
});
