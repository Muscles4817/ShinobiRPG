import { createRng } from '@/core';

import type { CombatantSetup, CombatTechnique } from '../../../../contract';
import { rethoughtLog } from '../../decisionLog';
import { createPlanEngine } from '../../engine';
import { betweenRounds, type ReadinessLook } from '../../rethink';
import { decode, type PlanFighter, type PlanState } from '../../state';
import { readinessLooked } from './between';
import { HOLD_OFFS } from './holdOff';
import { looked, lookingFrom } from './readying';

/**
 * What a thinking fighter holds foes off with between rounds, played out (`holdOff.ts`): nothing
 * weighed beside every hold-off it could keep, and the pick kept and noted as any rethink is.
 */

const GUST: CombatTechnique = {
  id: 'gust',
  name: 'Gust',
  discipline: 'ninjutsu',
  effects: [{ verb: 'damage', power: 12 }],
  chakraCost: 4,
  reach: ['mid', 'far'],
};
const SMASH: CombatTechnique = {
  id: 'smash',
  name: 'Smash',
  discipline: 'taijutsu',
  effects: [{ verb: 'damage', power: 20 }],
  chakraCost: 0,
};

function fighter(id: string, techniques: CombatTechnique[]): CombatantSetup {
  const v = 25;
  const attributes = {
    strength: v,
    speed: v,
    stamina: v,
    chakraControl: v,
    intellect: 30,
    perception: v,
    willpower: v,
    taijutsu: v,
    ninjutsu: v,
    genjutsu: 10,
    kenjutsu: 10,
    fuuinjutsu: 10,
  };
  return {
    id,
    name: id,
    attributes,
    health: 100,
    maxHealth: 100,
    chakra: 80,
    maxChakra: 80,
    techniques,
    perks: [],
  };
}

/** A brawler hero at mid range from a caster who thinks and holds off with Gust. */
function opening(): PlanState {
  const start = createPlanEngine().start(
    {
      player: fighter('hero', [SMASH]),
      allies: [],
      enemies: [fighter('foe', [GUST])],
      canFlee: false,
    },
    createRng(1),
  );
  const state = decode(start);
  const holdOff = { close: null, mid: 'jutsu:gust', far: 'jutsu:gust' };
  return {
    ...state,
    range: 'mid',
    seen: { hero: ['jutsu:smash'] },
    fighters: state.fighters.map((f) =>
      f.id === 'foe' ? { ...f, thinks: true as const, holdOff } : f,
    ),
  };
}

const foeOf = (s: PlanState) => s.fighters.find((f) => f.id === 'foe')!;
const holdOffsLooked = (s: PlanState, real: PlanFighter) =>
  looked(lookingFrom(s, real)!, HOLD_OFFS);

describe('a thinking fighter looks at what it holds foes off with', () => {
  it('weighs holding off with nothing beside everything it could hold off with', () => {
    const state = opening();
    const picks = holdOffsLooked(state, foeOf(state));
    for (const band of ['mid', 'far'] as const) {
      const cards = picks.find((p) => p.band === band)!.scores.map((s) => s.card);
      expect(cards).toEqual(expect.arrayContaining(['none', 'jutsu:gust']));
    }
  });

  it('has nothing to look at up close, where no one is held off', () => {
    const state = opening();
    const close = holdOffsLooked(state, foeOf(state)).find((p) => p.band === 'close')!;
    expect(close).toEqual({ band: 'close', id: null, scores: [] });
  });

  it('looks at its defences and its hold-offs both', () => {
    const state = opening();
    const { defence, holdOff } = readinessLooked(state, foeOf(state));
    expect(defence?.map((p) => p.band)).toEqual(['close', 'mid', 'far']);
    expect(holdOff?.map((p) => p.band)).toEqual(['close', 'mid', 'far']);
  });

  it('keeps the hold-off the look picked, and notes the change as a hold-off rethought', () => {
    const state = opening();
    const scores = [{ card: 'none', v: 1 }];
    const look: ReadinessLook = () => ({ holdOff: [{ band: 'mid', id: null, scores }] });
    const { fighters, changes } = betweenRounds(state.fighters, state.reads ?? {}, { look });
    expect(foeOf({ ...state, fighters }).holdOff).toEqual({
      close: null,
      mid: null,
      far: 'jutsu:gust',
    });
    expect(changes).toEqual([
      {
        fighterId: 'foe',
        to: null,
        reason: { k: 'holdOff', band: 'mid', from: 'jutsu:gust', scores },
      },
    ]);
    const logged = rethoughtLog({ ...state, decisions: [] }, changes).decisions;
    expect(logged?.[0]).toMatchObject({ why: 'rethink-hold', card: 'none' });
  });

  it('lets go of an emptied pouch of shuriken, though it plays out no better', () => {
    const state = opening();
    const empty = { id: 'shuriken', name: 'Shuriken', effect: 'volley' as const, count: 0 };
    const foe = foeOf(state);
    // At mid every choice plays out worse than where the round starts: none beats a bare 0.
    const holdOff = { close: null, mid: 'item:shuriken', far: null };
    const holding = { ...foe, items: [empty], holdOff };
    const held = { ...state, fighters: state.fighters.map((f) => (f.id === 'foe' ? holding : f)) };
    const mid = holdOffsLooked(held, holding).find((p) => p.band === 'mid')!;
    expect(mid.scores.map((s) => s.card)).not.toContain('item:shuriken');
    expect(mid.id).not.toBe('item:shuriken');
  });

  it('writes nothing it does not note: a hold-off it cannot use stays as it was', () => {
    const state = opening();
    const foe = { ...foeOf(state), holdOff: { close: null, mid: null, far: 'jutsu:nowhere' } };
    const look: ReadinessLook = () => ({ holdOff: [{ band: 'far', id: null, scores: [] }] });
    const { fighters, changes } = betweenRounds([foe], state.reads ?? {}, { look });
    expect(changes).toEqual([]);
    expect(fighters[0]?.holdOff).toEqual(foe.holdOff);
  });

  it('leaves the hold-offs of anyone who does not think as they were', () => {
    const state = opening();
    const { thinks: _thinks, ...plain } = foeOf(state);
    const fighters = state.fighters.map((f) => (f.id === 'foe' ? plain : f));
    const look: ReadinessLook = () => ({});
    const after = betweenRounds(fighters, state.reads ?? {}, { look }).fighters;
    expect(after.find((f) => f.id === 'foe')?.holdOff).toEqual(plain.holdOff);
  });
});
