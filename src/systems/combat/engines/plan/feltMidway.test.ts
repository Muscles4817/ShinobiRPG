import { createRng } from '@/core';

import type { CombatantSetup, CombatAttributes, CombatTechnique } from '../../contract';
import { useJutsu } from './jutsu';
import { fighterIn, initialFighters, type PlanFighter, type Round } from './state';

/**
 * A technique stops with its maker (`turnGoesOn.ts`): an area kick whose user a counter's answer
 * fells goes no further, so nothing more of it is told of them (the honesty bench's invariant).
 */

const sweep: CombatTechnique = {
  id: 'sweep',
  name: 'Sweep',
  discipline: 'taijutsu',
  spread: 'splash',
  effects: [{ verb: 'area', power: 10 }],
  chakraCost: 0,
};

const stats = (over: Partial<CombatAttributes>): CombatAttributes => ({
  strength: 20,
  speed: 20,
  stamina: 20,
  chakraControl: 20,
  intellect: 20,
  perception: 20,
  willpower: 20,
  taijutsu: 20,
  ninjutsu: 20,
  genjutsu: 20,
  kenjutsu: 20,
  fuuinjutsu: 20,
  ...over,
});

const setup = (id: string, attributes: CombatAttributes, health = 100): CombatantSetup => ({
  id,
  name: id,
  attributes,
  health,
  maxHealth: 100,
  chakra: 100,
  maxChakra: 100,
  techniques: [sweep],
});

/** A frail kicker among a counterer waiting for a blow and two others beside them. */
function crowded(): Round {
  const sharp = stats({ perception: 60, intellect: 60, taijutsu: 60, strength: 60 });
  const fighters = initialFighters({
    player: setup('kicker', stats({ speed: 5, taijutsu: 5 }), 1),
    allies: [],
    enemies: [setup('counterer', sharp), setup('left', stats({})), setup('right', stats({}))],
    canFlee: true,
  });
  const waiting = fighters.map((f): PlanFighter =>
    f.id === 'counterer' ? { ...f, committed: 'counter' } : f,
  );
  return { number: 1, fighters: waiting, range: 'close', story: [], seen: {}, intents: {} };
}

describe('a technique whose maker falls part-way', () => {
  it('tells nothing more of them once a counter has felled them', () => {
    let felled = 0;
    for (let seed = 1; seed <= 60; seed++) {
      const start = crowded();
      const kicker = fighterIn(start, 'kicker')!;
      const counterer = fighterIn(start, 'counterer')!;
      const turn = { actor: kicker, target: counterer, rng: createRng(seed) };
      const after = useJutsu(start, turn, sweep);
      if (fighterIn(after, 'kicker')!.health > 0) continue;
      felled += 1;
      // Their fall is the last thing told of the kick.
      const told = after.story.flatMap((e) => (e.kind === 'told' ? [e] : []));
      const fall = told.findIndex((e) => e.claims?.fallen);
      expect(told.slice(fall + 1).map((e) => e.text)).toEqual([]);
    }
    expect(felled).toBeGreaterThan(0);
  });
});
