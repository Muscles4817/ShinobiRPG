import { createRng } from '@/core';

import type { CombatantSetup } from '../../contract';
import { engagedAfter, engagedWith, FREE_STRIKE_CHANCE, turningBack } from './engagement';
import type { Engagement } from './exchangeShape';
import { initialFighters, type PlanFighter, type Round } from './state';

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

/** `ours` (the first is the player) against `theirs`, everyone close: one group. */
function crowd(ours: readonly string[], theirs: readonly string[], engaged: Engagement[]): Round {
  const [player = 'p', ...allies] = ours;
  const fighters = initialFighters({
    player: setup(player),
    allies: allies.map(setup),
    enemies: theirs.map(setup),
    canFlee: true,
  });
  return { number: 1, fighters, range: 'close', engaged, story: [], seen: {}, intents: {} };
}

const who = (round: Round, id: string): PlanFighter => round.fighters.find((f) => f.id === id)!;
const STEP_BACK = { kind: 'step', direction: 'back' } as const;
const STRIKE = { kind: 'strike' } as const;

/** Whether the turn drew a free strike from anyone, over many seeds. */
function strikesDrawn(round: Round, actor: string, target: string | undefined) {
  return [...Array(40).keys()].filter((seed) => {
    const turn = {
      actor: who(round, actor),
      target: target ? who(round, target) : undefined,
      rng: createRng(seed + 1),
    };
    return turningBack(round, turn, STEP_BACK).story.length > 0;
  }).length;
}

describe('engagements and turning your back', () => {
  it('a blow traded in a group engages the pair; a pair apart is let go', () => {
    const round = crowd(['a'], ['x', 'y'], []);
    const turn = { actor: who(round, 'a'), target: who(round, 'y'), rng: createRng(1) };
    const after = engagedAfter(round, turn, STRIKE);
    expect(engagedWith(after, 'a')).toEqual(['y']);
    expect(after.harried).toEqual(['y']);
    const apart = engagedAfter({ ...after, range: 'mid' }, turn, { kind: 'guard' });
    expect(apart.engaged).toBeUndefined();
  });

  it('one on one, drawing back from the foe you face draws nothing', () => {
    const round = crowd(['a'], ['x'], [['a', 'x']]);
    expect(strikesDrawn(round, 'a', 'x')).toBe(0);
  });

  it('pincered with nobody to cover you, drawing back draws a strike about as often as the chance', () => {
    const round = crowd(
      ['a'],
      ['x', 'y'],
      [
        ['a', 'x'],
        ['a', 'y'],
      ],
    );
    const drawn = strikesDrawn(round, 'a', 'x') / 40;
    expect(drawn).toBeGreaterThan(FREE_STRIKE_CHANCE - 0.25);
    expect(drawn).toBeLessThan(FREE_STRIKE_CHANCE + 0.25);
  });

  it('a foe a teammate is also engaged with is busy, and so is one under attack', () => {
    const covered = crowd(
      ['a', 'b'],
      ['x', 'y'],
      [
        ['a', 'x'],
        ['a', 'y'],
        ['b', 'y'],
      ],
    );
    expect(strikesDrawn(covered, 'a', 'x')).toBe(0);
    const shotAt = {
      ...crowd(
        ['a'],
        ['x', 'y'],
        [
          ['a', 'x'],
          ['a', 'y'],
        ],
      ),
      harried: ['y'],
    };
    expect(strikesDrawn(shotAt, 'a', 'x')).toBe(0);
  });

  it('attacking someone outside your engagements turns your back on them', () => {
    const round = crowd(['a'], ['x', 'y'], [['a', 'x']]);
    const drawn = [...Array(40).keys()].filter((seed) => {
      const turn = { actor: who(round, 'a'), target: who(round, 'y'), rng: createRng(seed + 1) };
      return turningBack(round, turn, STRIKE).story.length > 0;
    }).length;
    expect(drawn).toBeGreaterThan(0);
  });
});
