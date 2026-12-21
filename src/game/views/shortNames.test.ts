import type { CombatView } from '@/systems/combat';

import { fightNames, shortName } from './shortNames';

const field = (...names: string[]) => names.map((name) => ({ name }));

describe('short names on the stage', () => {
  it('reads a name by its last word, or a tally by the word before it', () => {
    expect(shortName('Bandit Archer')).toEqual({ label: 'Archer', mark: 'A' });
    expect(shortName('Hungry Ghost 2')).toEqual({ label: 'Ghost 2', mark: 'G2' });
    expect(shortName('Kaen')).toEqual({ label: 'Kaen', mark: 'K' });
  });

  it('tells apart two fighters whose names end alike', () => {
    const all = field('Hiruzen', 'Reanimated First Hokage', 'Reanimated Second Hokage');
    expect(shortName('Reanimated First Hokage', all)).toEqual({
      label: 'First Hokage',
      mark: 'FH',
    });
    expect(shortName('Reanimated Second Hokage', all).mark).toBe('SH');
    expect(shortName('Hiruzen', all).mark).toBe('H');
  });

  it('gives a seal another letter when two names start alike', () => {
    const all = field('Kaen', 'Kiba');
    expect(shortName('Kaen', all).mark).toBe('Ka');
    expect(shortName('Kiba', all).mark).toBe('Ki');
  });

  it('numbers fighters who share a whole name', () => {
    const all = [
      { id: 'a', name: 'Hiruzen' },
      { id: 'b', name: 'Hiruzen’s shadow clone' },
      { id: 'c', name: 'Hiruzen’s shadow clone' },
    ];
    expect(shortName('Hiruzen’s shadow clone', all, 'b')).toEqual({ label: 'clone 1', mark: 'C1' });
    expect(shortName('Hiruzen’s shadow clone', all, 'c').mark).toBe('C2');
    expect(shortName('Hiruzen', all, 'a').mark).toBe('ひ');
  });

  it('seals a fighter with the first sound of their short name, unless another’s matches', () => {
    const all = [
      { id: 'chief', name: 'Bandit Chief' },
      { id: 'archer', name: 'Bandit Archer' },
      { id: 'thug', name: 'Bandit Thug' },
      { id: 'kaito', name: 'Kaito' },
      { id: 'kame', name: 'Kame' },
    ];
    const seal = (id: string) => shortName(all.find((f) => f.id === id)!.name, all, id).mark;
    expect(['chief', 'archer', 'thug'].map(seal)).toEqual(['ち', 'あ', 'T']);
    expect(seal('kaito')).not.toBe(seal('kame'));
  });

  it('keeps every seal in a crowded fight apart', () => {
    const all = field('Bandit Archer', 'Ronin Archer', 'Aoi', 'Hungry Ghost 1', 'Hungry Ghost 2');
    const marks = all.map((f) => shortName(f.name, all).mark);
    expect(new Set(marks).size).toBe(marks.length);
  });

  it('names everyone who has stood in the fight, so a seal holds once a clone is gone', () => {
    const body = {
      side: 'enemy' as const,
      health: 9,
      maxHealth: 9,
      chakra: 0,
      maxChakra: 0,
      statuses: [],
    };
    const view: CombatView = {
      round: 2,
      combatants: [
        { id: 'aoi', name: 'Aoi', ...body, side: 'player' },
        { id: 'ao', name: 'Aoba', ...body },
      ],
      cast: [{ id: 'clone', name: 'Aoi’s clone', side: 'player' }],
      story: [],
      options: [],
    };
    const names = fightNames(view);
    expect([...names.keys()]).toEqual(['clone', 'aoi', 'ao']);
    expect(names.get('aoi')).toEqual(shortName('Aoi', [...view.combatants, ...view.cast!], 'aoi'));
    expect(fightNames(view)).toBe(names);
  });

  it('keeps twins’ numbers once one of them is gone', () => {
    const clone = { name: 'Shadow clone', side: 'player' as const };
    const body = { health: 9, maxHealth: 9, chakra: 0, maxChakra: 0, statuses: [] };
    const cast = ['a', 'b', 'c'].map((id) => ({ id, ...clone }));
    const view: CombatView = {
      round: 3,
      combatants: [
        { id: 'b', ...clone, ...body },
        { id: 'c', ...clone, ...body },
      ],
      cast,
      story: [],
      options: [],
    };
    const names = fightNames(view);
    expect(['a', 'b', 'c'].map((id) => names.get(id)?.label)).toEqual([
      'clone 1',
      'clone 2',
      'clone 3',
    ]);
  });
});
