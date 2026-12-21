import { createRng } from '@/core';

import type { CombatantSetup } from '../../contract';
import { distraction, DISTRACTED_SLIPS, engagedWith } from './engaged';
import { engagedAfter, FREE_STRIKE_CHANCE, pastFreeStrikes, turningBack } from './engagement';
import type { Card } from './cards';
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
const SEEDS = 40;
const PINCER: Engagement[] = [
  ['a', 'x'],
  ['a', 'y'],
];

/** How many of the seeds the turn drew a free strike from anyone. */
function strikesDrawn(round: Round, actor: string, target: string, card: Card = STEP_BACK) {
  return [...Array(SEEDS).keys()].filter((seed) => {
    const turn = { actor: who(round, actor), target: who(round, target), rng: createRng(seed + 1) };
    return turningBack(round, turn, card).story.length > 0;
  }).length;
}

describe('engagements and turning your back', () => {
  it('a blow traded in a group engages the pair; a pair apart is let go', () => {
    const round = crowd(['a'], ['x', 'y'], []);
    const turn = { actor: who(round, 'a'), target: who(round, 'y'), rng: createRng(1) };
    const after = engagedAfter(round, turn, STRIKE);
    expect(engagedWith(after, 'a')).toEqual(['y']);
    expect(engagedAfter(after, turn, STRIKE).engaged).toEqual([['a', 'y']]);
    const apart = engagedAfter({ ...after, range: 'mid' }, turn, { kind: 'guard' });
    expect(apart.engaged).toBeUndefined();
  });

  it('one on one, drawing back from the foe you face draws nothing', () => {
    const round = crowd(['a'], ['x'], [['a', 'x']]);
    expect(strikesDrawn(round, 'a', 'x')).toBe(0);
  });

  it('pincered with nobody to cover you, drawing back draws a strike about as often as the chance', () => {
    const drawn = strikesDrawn(crowd(['a'], ['x', 'y'], PINCER), 'a', 'x') / SEEDS;
    expect(drawn).toBeGreaterThan(FREE_STRIKE_CHANCE - 0.25);
    expect(drawn).toBeLessThan(FREE_STRIKE_CHANCE + 0.25);
  });

  it('a foe a teammate is also engaged with is busy, and so is one under attack', () => {
    const covered = crowd(['a', 'b'], ['x', 'y'], [...PINCER, ['b', 'y']]);
    expect(strikesDrawn(covered, 'a', 'x')).toBe(0);
    const shotAt = { ...crowd(['a'], ['x', 'y'], PINCER), harried: ['y'] };
    expect(strikesDrawn(shotAt, 'a', 'x')).toBe(0);
  });

  it('attacking someone outside your engagements turns your back on them', () => {
    const round = crowd(['a'], ['x', 'y'], [['a', 'x']]);
    expect(strikesDrawn(round, 'a', 'y', STRIKE)).toBeGreaterThan(0);
  });

  it('marks whom a played attack hits busy, once, and nobody when the card never plays', () => {
    const round = crowd(['a'], ['x', 'y'], [['a', 'x']]);
    const turn = { actor: who(round, 'a'), target: who(round, 'y'), rng: createRng(1) };
    const played = pastFreeStrikes({ ...round, harried: ['y'] }, turn, STRIKE, (r) => r);
    expect(played.harried).toEqual(['y']);
    const felled = round.fighters.map((f) => (f.id === 'a' ? { ...f, health: 0 } : f));
    const never = pastFreeStrikes({ ...round, fighters: felled }, turn, STRIKE, (r) => r);
    expect(never.harried).toBeUndefined();
  });

  it('an engaged fighter slips less of an attack from outside their engagements', () => {
    const round = crowd(['a', 'b'], ['x', 'y'], [['a', 'x']]);
    const x = who(round, 'x');
    expect(distraction(round, x, 'a')).toBe(1);
    expect(distraction(round, { ...x, id: 'x-shadow', shadowOf: 'x' }, 'a')).toBe(1);
    expect(distraction(round, who(round, 'y'), 'a')).toBe(DISTRACTED_SLIPS);
    expect(distraction(round, who(round, 'y'), 'b')).toBe(1);
    const shadow = { ...x, id: 'x-shadow', shadowOf: 'x' };
    const struckByShadow = { ...round, fighters: [...round.fighters, shadow] };
    const engaged: Engagement[] = [['x-shadow', 'a']];
    expect(distraction({ ...struckByShadow, engaged }, x, 'a')).toBe(1);
  });
});
