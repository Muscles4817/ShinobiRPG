import type { Element } from '@/systems/techniques';

import type { CombatantSetup, CombatTechnique } from '../../contract';
import { substitutionsReady } from './footwork';
import { initialFighters, type PlanFighter, type Round } from './state';
import { walledOff } from './walls';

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

const wall = (size: 'small' | 'big', element?: Element): CombatTechnique => ({
  id: `${size}-wall`,
  name: 'Clay Wall',
  discipline: 'ninjutsu',
  effects: [{ verb: 'substitute', power: 10 }],
  reach: ['close', 'mid', 'far'],
  chakraCost: 6,
  wall: size,
  ...(element ? { element } : {}),
});

function setup(id: string, techniques: CombatTechnique[] = []): CombatantSetup {
  const pool = { health: 100, maxHealth: 100, chakra: 60, maxChakra: 60 };
  return { id, name: id, attributes, ...pool, techniques };
}

/** A wall kept ready at every distance. */
function walling(f: PlanFighter, t: CombatTechnique): PlanFighter {
  const card = `jutsu:${t.id}` as const;
  return { ...f, reactions: { close: card, mid: card, far: card } };
}

/**
 * `a`, `b` and `c` locked with `x`; `z` stands off at mid from them all. `b` keeps `t` ready.
 */
function field(t: CombatTechnique): Round {
  const fighters = initialFighters({
    player: setup('a'),
    allies: [setup('b', [t]), setup('c')],
    enemies: [setup('x'), setup('z')],
    canFlee: true,
  }).map((f) => (f.id === 'b' ? walling(f, t) : f));
  const distances = {
    'a|x': 'close',
    'b|x': 'close',
    'c|x': 'close',
    'a|z': 'mid',
    'b|z': 'mid',
    'c|z': 'mid',
  } as const;
  return { number: 1, fighters, range: 'close', distances, story: [], seen: {}, intents: {} };
}

const who = (round: Round, id: string) => round.fighters.find((f) => f.id === id)!;

function strike(round: Round, from: string, on: string, element?: Element) {
  const hit = {
    target: who(round, on),
    attacker: who(round, from),
    what: 'Ember Breath',
    discipline: 'ninjutsu' as const,
    ...(element ? { element } : {}),
  };
  return walledOff(round, hit);
}

describe('a wall raised over a teammate', () => {
  it('takes a hit from outside the group, paid for by its maker', () => {
    const round = field(wall('small'));
    const walled = strike(round, 'z', 'a');
    expect(walled?.escaped).toBe(true);
    const maker = who(walled!.round, 'b');
    expect(maker.chakra).toBeLessThan(60);
    expect(maker.sheltering).toBe('a');
  });

  it('never stands between foes in the same group', () => {
    expect(strike(field(wall('big')), 'x', 'a')).toBeNull();
  });

  it('a small one shelters one teammate a round, a big one all of them', () => {
    // A fire wall feeds on wind and still stands, but it already has someone to shelter.
    const small = strike(field(wall('small', 'fire')), 'z', 'a', 'wind')!;
    expect(who(small.round, 'b').substituteSpent).toBeUndefined();
    expect(strike(small.round, 'z', 'c', 'wind')).toBeNull();
    expect(strike(small.round, 'z', 'a', 'wind')?.escaped).toBe(true);
    // A new round, a new one to shelter.
    const next = { ...small.round, fighters: substitutionsReady(small.round.fighters) };
    expect(strike(next, 'z', 'c', 'wind')?.escaped).toBe(true);
    const big = field(wall('big'));
    expect(strike(big, 'z', 'a')?.escaped).toBe(true);
    expect(who(strike(big, 'z', 'a')!.round, 'b').sheltering).toBeUndefined();
  });

  it('breaks against an element that overpowers it, and the hit comes through', () => {
    const walled = strike(field(wall('small', 'fire')), 'z', 'a', 'water');
    expect(walled?.escaped).toBe(false);
    expect(who(walled!.round, 'b').substituteSpent).toBe(true);
  });

  it('shelters no one outside its maker’s group', () => {
    const round = field(wall('big'));
    const apart = { ...round, distances: { ...round.distances, 'b|x': 'mid' as const } };
    expect(strike(apart, 'z', 'a')).toBeNull();
  });
});
