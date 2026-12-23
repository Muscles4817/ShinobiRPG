import { createRng } from '@/core';

import type { CombatantSetup } from '../../contract';
import { distanceBetween } from './distance';
import { leapClear } from './leap';
import { respaced } from './movers';
import { staged } from './staging';
import { initialFighters, type Reactions, type Round } from './state';

/** Who moved is noted as each move happens (`movers.ts`), and the turn's lines carry it. */

const attributes = {
  strength: 20,
  speed: 20,
  stamina: 20,
  chakraControl: 20,
  intellect: 20,
  perception: 40,
  willpower: 20,
  taijutsu: 20,
  ninjutsu: 20,
  genjutsu: 20,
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
    chakra: 80,
    maxChakra: 80,
    techniques: [],
  };
}

/** The hero and a foe who springs clear of what it dodges, standing at mid range. */
function atMid(): Round {
  const reactions: Reactions = { close: 'dodge-clear', mid: 'dodge-clear', far: 'dodge-clear' };
  const fighters = initialFighters({
    player: setup('hero'),
    allies: [],
    enemies: [setup('foe')],
    canFlee: false,
  }).map((f) => (f.isPlayer ? f : { ...f, reactions }));
  return { number: 1, fighters, range: 'mid', story: [], seen: {}, intents: {} };
}

const told = (round: Round) => round.story.flatMap((e) => (e.kind === 'told' ? [e] : []));

describe('who moved in a turn', () => {
  it('notes both of a pair whose distance changed, and no one when none did', () => {
    const round = atMid();
    expect([...(respaced(round, { range: 'close' }).movers ?? [])].sort()).toEqual(['foe', 'hero']);
    expect(respaced(round, { range: 'mid' }).movers).toBeUndefined();
  });

  it('a step in undone by a spring back in the same turn still moved the stepper', () => {
    const before = atMid();
    const [hero, foe] = before.fighters;
    // The hero steps in close and is dodged; the foe springs back to mid.
    const stepped = respaced(
      {
        ...before,
        story: [{ kind: 'told', text: 'hero darts in close.', claims: { moved: 'hero' } }],
      },
      { range: 'close' },
    );
    const slipped = { attacker: hero!, weight: 'heavy' as const, rng: createRng(1) };
    const after = leapClear(stepped, foe!, slipped);
    expect(distanceBetween(after, 'hero', 'foe')).toBe('mid');
    const lines = told(staged(before, after, 'hero'));
    expect(lines[0]?.moved).toContain('hero');
    // The record is the turn's: the staged turn lets it go.
    expect(staged(before, after, 'hero').movers).toBeUndefined();
  });
});
