import { createRng } from '@/core';

import type { CombatantSetup, CombatTechnique } from '../../contract';
import { readSpread } from '../../rules/tags';
import { reachedBy } from './spread';
import { initialFighters, type Round } from './state';

const attributes = {
  strength: 10,
  speed: 10,
  stamina: 20,
  chakraControl: 10,
  intellect: 10,
  perception: 10,
  willpower: 10,
  taijutsu: 10,
  ninjutsu: 10,
  genjutsu: 10,
  kenjutsu: 10,
  fuuinjutsu: 10,
};

function setup(id: string): CombatantSetup {
  return {
    id,
    name: id,
    attributes,
    health: 100,
    maxHealth: 100,
    chakra: 60,
    maxChakra: 60,
    techniques: [],
  };
}

/** `a` and their mate `b` against `x`, `y` and `z`: `b`, `x` and `y` in one press, `a` and `z` at mid. */
function field(): Round {
  const fighters = initialFighters({
    player: setup('a'),
    allies: [setup('b')],
    enemies: ['x', 'y', 'z'].map(setup),
    canFlee: true,
  });
  const distances = {
    'b|x': 'close',
    'b|y': 'close',
    'a|x': 'mid',
    'a|y': 'mid',
    'a|z': 'mid',
    'b|z': 'mid',
  } as const;
  return { number: 1, fighters, range: 'mid', distances, story: [], seen: {}, intents: {} };
}

const technique = (spread: CombatTechnique['spread']): CombatTechnique => ({
  id: 'blast',
  name: 'Blast',
  discipline: 'ninjutsu',
  effects: [{ verb: 'damage', power: 10 }],
  chakraCost: 5,
  ...(spread ? { spread } : {}),
});

function reached(spread: CombatTechnique['spread'], target: string) {
  const round = field();
  const who = (id: string) => round.fighters.find((f) => f.id === id);
  const turn = { actor: who('a')!, target: who(target), rng: createRng(1) };
  const reach = reachedBy(round, turn, technique(spread));
  return { ids: reach.reached.map((f) => f.id).sort(), centre: reach.splashCentre };
}

describe('whom a technique reaches by its spread', () => {
  it('a single one reaches its target', () => {
    expect(reached('single', 'x').ids).toEqual(['x']);
  });

  it('a splash lands on its centre’s group, the maker’s mate in it too, centred on the target', () => {
    expect(reached('splash', 'x')).toEqual({ ids: ['b', 'x', 'y'], centre: 'x' });
  });

  it('an area lands on the group at the same odds; out of any group, on those as far away', () => {
    expect(reached('area', 'y')).toEqual({ ids: ['b', 'x', 'y'], centre: undefined });
    expect(reached('area', 'z').ids).toEqual(['z']);
  });

  it('a vast one reaches every foe', () => {
    expect(reached('vast', 'z').ids).toEqual(['x', 'y', 'z']);
  });

  it('a technique with no spread declared reads one from what it does', () => {
    const area = (size: 'small' | 'wide' | 'vast') => ({
      effects: [{ verb: 'area' as const, power: 10, size }],
    });
    expect(
      ['small', 'wide', 'vast'].map((s) =>
        readSpread({ ...technique(undefined), ...area(s as 'small') }),
      ),
    ).toEqual(['splash', 'area', 'vast']);
    expect(readSpread(technique(undefined))).toBe('single');
  });
});
