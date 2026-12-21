import { createRng } from '@/core';

import type { CombatantSetup, RangeBand } from '../../contract';
import { RANGE_BANDS } from '../../rules/range';
import { distanceBetween, pairKey, type FieldSpacing, type PairMove } from './distance';
import { GROUP_CAP, groupsOf, joinedBeside, regrouped, shutOut, withMoves } from './groups';
import { initialFighters, type PlanFighter } from './state';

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
  const base = { id, name: id, attributes, health: 100, maxHealth: 100, chakra: 60 };
  return { ...base, maxChakra: 60, techniques: [] };
}

/** `ours` on the player's side (the first is the player) against `theirs`, all at `range`. */
function field(ours: readonly string[], theirs: readonly string[], range: RangeBand = 'far') {
  const [player = 'p', ...allies] = ours;
  const fighters = initialFighters({
    player: setup(player),
    allies: allies.map(setup),
    enemies: theirs.map(setup),
    canFlee: true,
  });
  return { fighters, range } satisfies FieldSpacing;
}

type Field = ReturnType<typeof field> & {
  readonly distances?: Readonly<Record<string, RangeBand>>;
};

function moved(spacing: Field, moves: readonly PairMove[]): Field {
  return { ...spacing, distances: withMoves(spacing, moves) };
}

const at = (spacing: Field, a: string, b: string) => distanceBetween(spacing, a, b);
const sorted = (spacing: Field) => groupsOf(spacing).map((g) => [...g].sort());

/** What must always hold: whole groups, the cap, and one distance from outside. */
function holdsTrue(spacing: Field): void {
  const groups = groupsOf(spacing);
  const foesOf = (f: PlanFighter, ids: readonly string[]) =>
    spacing.fighters.filter((o) => ids.includes(o.id) && o.side !== f.side);
  for (const group of groups) {
    for (const f of spacing.fighters.filter((x) => group.includes(x.id))) {
      for (const foe of foesOf(f, group)) expect(at(spacing, f.id, foe.id)).toBe('close');
    }
    for (const side of ['player', 'enemy']) {
      const placed = spacing.fighters.filter(
        (f) => group.includes(f.id) && f.side === side && !f.shadowOf,
      );
      expect(placed.length).toBeLessThanOrEqual(GROUP_CAP);
    }
    for (const o of spacing.fighters.filter((x) => !group.includes(x.id))) {
      const bands = new Set(foesOf(o, group).map((m) => at(spacing, o.id, m.id)));
      expect(bands.size).toBeLessThanOrEqual(1);
    }
  }
}

describe('engagement groups', () => {
  it('two who come close start a group; one-on-one, it is only their pair', () => {
    const duel = moved(field(['a'], ['x']), [{ mover: 'a', from: 'x', to: 'close' }]);
    expect(sorted(duel)).toEqual([['a', 'x']]);
    const apart = moved(duel, [{ mover: 'a', from: 'x', to: 'mid' }]);
    expect(groupsOf(apart)).toEqual([]);
    expect(at(apart, 'a', 'x')).toBe('mid');
  });

  it('keeps the chain the plan traced true to one place', () => {
    let f: Field = field(['a', 'b'], ['x', 'y']);
    f = moved(f, [{ mover: 'a', from: 'x', to: 'close' }]);
    f = moved(f, [{ mover: 'b', from: 'y', to: 'close' }]);
    // B goes for X: out of their own group, one step towards X's.
    f = moved(f, [{ mover: 'b', from: 'x', to: 'mid' }]);
    expect(at(f, 'b', 'y')).toBe('mid');
    f = moved(f, [{ mover: 'b', from: 'x', to: 'close' }]);
    expect(sorted(f)).toEqual([['a', 'b', 'x']]);
    // Y stands where the group stands from them: far from A and from B.
    expect(at(f, 'y', 'a')).toBe('far');
    expect(at(f, 'y', 'b')).toBe('far');
    holdsTrue(f);
  });

  it('a newcomer to a group is close to every foe in it', () => {
    let f: Field = field(['a'], ['x', 'y']);
    f = moved(f, [{ mover: 'a', from: 'x', to: 'close' }]);
    f = moved(f, [{ mover: 'y', from: 'a', to: 'close' }]);
    expect(sorted(f)).toEqual([['a', 'x', 'y']]);
  });

  it('holds three a side; a fourth lands beside it at mid and steps in when a place opens', () => {
    let f: Field = field(['a', 'b', 'c', 'd'], ['x']);
    for (const id of ['a', 'b', 'c', 'd']) f = moved(f, [{ mover: id, from: 'x', to: 'close' }]);
    expect(sorted(f)).toEqual([['a', 'b', 'c', 'x']]);
    expect(at(f, 'd', 'x')).toBe('mid');
    f = moved(f, [{ mover: 'c', from: 'x', to: 'mid' }]);
    f = moved(f, [{ mover: 'd', from: 'x', to: 'close' }]);
    expect(sorted(f)).toEqual([['a', 'b', 'd', 'x']]);
  });

  it('going in on a back-row foe past the front row makes one patch of both', () => {
    let f: Field = field(['a', 'b'], ['x', 'y']);
    f = moved(f, [{ mover: 'a', from: 'x', to: 'close' }]);
    // B goes for Y behind X, and comes as near X on the way (`closingIn`).
    f = moved(f, [
      { mover: 'b', from: 'y', to: 'close' },
      { mover: 'b', from: 'x', to: 'close' },
    ]);
    expect(sorted(f)).toEqual([['a', 'b', 'x', 'y']]);
    holdsTrue(f);
  });

  it('names a move the full side kept out, so it is told as that', () => {
    let f: Field = field(['a', 'b', 'c', 'd'], ['x']);
    for (const id of ['a', 'b', 'c']) f = moved(f, [{ mover: id, from: 'x', to: 'close' }]);
    const move = { mover: 'd', from: 'x', to: 'close' } as const;
    expect(shutOut([move], moved(f, [move]))).toEqual(move);
    expect(shutOut([{ ...move, mover: 'c' }], f)).toBeUndefined();
  });

  it('shadow clones crowd round their maker and take no place', () => {
    const base = field(['a', 'b', 'c'], ['x']);
    const maker = base.fighters.find((f) => f.id === 'a')!;
    const clones = ['k1', 'k2'].map((id) => ({ ...maker, id, shadowOf: 'a' }));
    let f: Field = { ...base, fighters: [...base.fighters, ...clones] };
    for (const id of ['a', 'b', 'c']) f = moved(f, [{ mover: id, from: 'x', to: 'close' }]);
    f = { ...f, ...joinedBeside(f, ['k1', 'k2'], maker) };
    expect(sorted(f)).toEqual([['a', 'b', 'c', 'k1', 'k2', 'x']]);
  });

  it('one who leaves stands at one distance from the group; a group of one side ends', () => {
    let f: Field = field(['a', 'b'], ['x']);
    f = moved(f, [{ mover: 'a', from: 'x', to: 'close' }]);
    f = moved(f, [{ mover: 'b', from: 'x', to: 'close' }]);
    f = moved(f, [{ mover: 'x', from: 'a', to: 'mid' }]);
    expect(groupsOf(f)).toEqual([]);
    expect(at(f, 'x', 'a')).toBe('mid');
    expect(at(f, 'x', 'b')).toBe('mid');
  });

  it('rebuilds a crowd that opens up close, capped per side', () => {
    const crowd = field(['a', 'b', 'c', 'd'], ['w', 'x', 'y', 'z'], 'close');
    const f: Field = { ...crowd, ...regrouped(crowd) };
    expect(sorted(f)).toEqual([
      ['a', 'b', 'c', 'w', 'x', 'y'],
      ['d', 'z'],
    ]);
    expect(at(f, 'd', 'w')).toBe('mid');
    holdsTrue(f);
  });

  it('hands back a fight already true to its groups as it was', () => {
    const duel = moved(field(['a'], ['x']), [{ mover: 'a', from: 'x', to: 'close' }]);
    expect(regrouped(duel).distances).toBe(duel.distances);
    expect(regrouped(field(['a', 'b'], ['x'], 'close'))).toEqual({});
  });

  it('rebuilds pairs saved before groups that do not agree', () => {
    const chain: Field = {
      ...field(['a', 'b'], ['x', 'y']),
      distances: {
        [pairKey('a', 'x')]: 'close',
        [pairKey('b', 'x')]: 'close',
        [pairKey('b', 'y')]: 'close',
      },
    };
    holdsTrue({ ...chain, ...regrouped(chain) });
  });

  it('stays true to one place through any run of moves', () => {
    const ids = { ours: ['a', 'b', 'c', 'd'], theirs: ['w', 'x', 'y'] };
    for (let seed = 1; seed <= 40; seed++) {
      const rng = createRng(seed);
      let f: Field = field(ids.ours, ids.theirs, RANGE_BANDS[seed % 3]);
      f = { ...f, ...regrouped(f) };
      for (let i = 0; i < 30; i++) {
        const mover = rng.pick(f.fighters);
        const foes = f.fighters.filter((o) => o.side !== mover.side);
        const to = rng.pick(RANGE_BANDS);
        f = moved(f, [{ mover: mover.id, from: rng.pick(foes).id, to }]);
        holdsTrue(f);
      }
    }
  });
});
