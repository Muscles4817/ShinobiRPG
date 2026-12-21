import { createRng } from '@/core';

import type { CombatantSetup, CombatTechnique } from '../../../../contract';
import { createPlanEngine } from '../../engine';
import { decode, plainSlots, type PlanFighter, type PlanState } from '../../state';
import { asKnownTo } from './fair';
import { planFor } from './search';

/**
 * A thinking fighter looks ahead with only what it could know (`fair.ts`; the combat AI plan's
 * fair-information test, Part 12): never an opponent's real plan, nor a card it hasn't seen.
 */

const jab: CombatTechnique = {
  id: 'jab',
  name: 'Jab',
  discipline: 'taijutsu',
  effects: [{ verb: 'damage', power: 12 }],
  chakraCost: 0,
};
const hidden: CombatTechnique = {
  id: 'hidden',
  name: 'Hidden Blow',
  discipline: 'taijutsu',
  effects: [{ verb: 'damage', power: 45 }],
  chakraCost: 6,
};
const stun: CombatTechnique = {
  id: 'stun',
  name: 'Stun',
  discipline: 'taijutsu',
  effects: [{ verb: 'daze', power: 12 }],
  chakraCost: 4,
};

function fighter(
  id: string,
  techniques: CombatTechnique[],
  perks: CombatantSetup['perks'] = [],
): CombatantSetup {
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
    techniques,
    perks,
  };
}

function opening(heroKit: CombatTechnique[], foePerks: CombatantSetup['perks'] = []): PlanState {
  const engine = createPlanEngine();
  const state = engine.start(
    {
      player: fighter('hero', heroKit),
      allies: [],
      enemies: [fighter('foe', [jab, stun], foePerks)],
      canFlee: false,
    },
    createRng(1),
  );
  return { ...decode(state), range: 'close' };
}

const hero = (s: PlanState) => s.fighters.find((f) => f.id === 'hero')!;

function withHero(s: PlanState, patch: Partial<PlanFighter>): PlanState {
  return { ...s, fighters: s.fighters.map((f) => (f.id === 'hero' ? { ...f, ...patch } : f)) };
}

const ids = (f: PlanFighter) => f.techniques.map((t) => t.id);

describe('the fight as a thinking fighter could know it', () => {
  it('keeps only the cards seen of an opponent, and its own side whole', () => {
    const start = { ...opening([jab, hidden]), seen: { hero: ['jutsu:jab'] } };
    const known = asKnownTo(start, 'foe');
    expect(ids(hero(known))).toEqual(['jab']);
    expect(ids(known.fighters.find((f) => f.id === 'foe')!)).toEqual(['jab', 'stun']);
  });

  it('keeps the card an opponent announced, seen or not', () => {
    const start = { ...opening([jab, hidden]), intents: { hero: 'jutsu:hidden' } };
    expect(ids(hero(asKnownTo(start, 'foe')))).toEqual(['hidden']);
  });

  it('keeps what an opponent’s effect in play runs on, so it still works in the look', () => {
    const start = withHero(opening([jab, hidden]), {
      meditating: { techniqueId: 'hidden', health: 50 },
    });
    expect(ids(hero(asKnownTo(start, 'foe')))).toEqual(['hidden']);
  });

  it('reads every card with insight', () => {
    const known = asKnownTo(opening([jab, hidden], ['insight']), 'foe');
    expect(ids(hero(known))).toEqual(['jab', 'hidden']);
  });

  it('never carries an opponent’s real plan into the look', () => {
    const start = withHero(opening([jab, hidden], ['insight']), {
      loadout: { close: plainSlots(['jutsu:hidden']), mid: [], far: [] },
    });
    const real = hero(start).loadout;
    expect(hero(asKnownTo(start, 'foe')).loadout).not.toEqual(real);
  });

  it('decides the same whatever it couldn’t know: the opponent’s slots and unseen cards', () => {
    const plain = opening([jab]);
    const other = withHero(opening([jab, hidden]), {
      loadout: { close: plainSlots(['jutsu:hidden']), mid: [], far: [] },
    });
    const decide = (state: PlanState) => planFor({ state, selfId: 'foe', budget: 40, seedBase: 3 });
    const a = decide(plain);
    const b = decide(other);
    expect(b?.sequence).toEqual(a?.sequence);
    expect(b?.value).toBeCloseTo(a?.value ?? Number.NaN, 6);
  });
});

describe('the look decides', () => {
  it('plays what it scored best, whatever the fighter would have done anyway', () => {
    for (const kit of [[jab], [jab, stun]]) {
      for (let seedBase = 0; seedBase < 12; seedBase++) {
        const plan = planFor({ state: opening(kit), selfId: 'foe', budget: 40, seedBase });
        expect(plan?.weighed.best.card).toBe(plan?.sequence.join('>'));
      }
    }
  });

  it('counts the glance as paid, so a small budget still scores as many plans as it affords', () => {
    for (const budget of [8, 12]) {
      const plan = planFor({ state: opening([jab]), selfId: 'foe', budget, seedBase: 1 });
      expect(plan?.weighed.tried).toBeGreaterThanOrEqual(budget / 2);
    }
  });
});
