import { createRng } from '@/core';

import type { CombatantSetup, CombatTechnique } from '../../../../contract';
import { createPlanEngine } from '../../engine';
import { resolveExchange } from '../../round';
import { decode, type PlanFighter, type PlanState } from '../../state';
import { bestTarget } from '../../targeting';
import { otherAims } from './aims';
import { planFor } from './search';

/**
 * A thinking fighter's look chooses whom to go for as well as what to play (`aims.ts`): each
 * card at every foe it could reach, the fighter's own judgement the line with no aim.
 */

const jab: CombatTechnique = {
  id: 'jab',
  name: 'Jab',
  discipline: 'taijutsu',
  effects: [{ verb: 'damage', power: 12 }],
  chakraCost: 0,
};
const JAB = 'jutsu:jab';

function fighter(id: string): CombatantSetup {
  const v = 25;
  return {
    id,
    name: id,
    attributes: {
      strength: v,
      speed: v,
      stamina: v,
      chakraControl: v,
      intellect: 30,
      perception: v,
      willpower: v,
      taijutsu: v,
      ninjutsu: 10,
      genjutsu: 10,
      kenjutsu: 10,
      fuuinjutsu: 10,
    },
    health: 100,
    maxHealth: 100,
    chakra: 80,
    maxChakra: 80,
    techniques: [jab],
    perks: [],
  };
}

function opening(allies: number): PlanState {
  const state = createPlanEngine().start(
    {
      player: fighter('hero'),
      allies: Array.from({ length: allies }, (_, i) => fighter(`ally${i}`)),
      enemies: [fighter('foe')],
      canFlee: false,
    },
    createRng(1),
  );
  return { ...decode(state), range: 'close' };
}

const byId = (s: PlanState, id: string) => s.fighters.find((f) => f.id === id)!;
const foe = (s: PlanState) => byId(s, 'foe');
const others = (s: PlanState) => s.fighters.filter((f) => f.side === 'player');

describe('whom a thinking fighter goes for', () => {
  it('tries a card at every foe it reaches but the one it would go for anyway', () => {
    const start = opening(2);
    const anyway = bestTarget(foe(start), others(start))!;
    const aims = otherAims(start, foe(start), JAB);
    expect(aims).toHaveLength(2);
    expect(aims).not.toContain(anyway.id);
  });

  it('has no one else to try alone with one foe', () => {
    expect(otherAims(opening(0), foe(opening(0)), JAB)).toEqual([]);
  });

  it('never tries a shadow clone on its own: the engine settles which body is real', () => {
    const start = opening(0);
    const clone: PlanFighter = { ...byId(start, 'hero'), id: 'hero-clone', shadowOf: 'hero' };
    const withClone = { ...start, fighters: [...start.fighters, clone] };
    expect(otherAims(withClone, foe(withClone), JAB)).toEqual([]);
  });

  it('weighs the card at the others too, and plays whom it chose', () => {
    const alone = planFor({ state: opening(0), selfId: 'foe', budget: 60, seedBase: 1 });
    const crowd = planFor({ state: opening(2), selfId: 'foe', budget: 60, seedBase: 1 });
    expect(crowd!.weighed.tried).toBeGreaterThan(alone!.weighed.tried);
  });

  it('goes for whom it announced, not whom its judgement would pick', () => {
    const start = opening(2);
    const anyway = bestTarget(foe(start), others(start))!;
    const [aim] = otherAims(start, foe(start), JAB);
    const told = { ...start, intents: { foe: JAB }, aims: { foe: aim! } };
    const after = resolveExchange(told, createRng(4));
    const struck = (s: PlanState, id: string) => byId(s, id).health < byId(start, id).health;
    expect(struck(after, aim!)).toBe(true);
    expect(struck(after, anyway.id)).toBe(false);
  });
});
