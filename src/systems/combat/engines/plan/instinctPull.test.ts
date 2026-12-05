import { createRng } from '@/core';

import type { CombatantSetup, CombatTechnique } from '../../contract';
import { chakraWorth } from '../../rules/worth';
import { chooseWhy } from './choose';
import { fighterModel } from './fighterModel';
import { initialFighters, plainSlots, type PlanFighter } from './state';
import { weighted } from './weighing';

/**
 * What instinct reaches for is read from how hard a technique hits, never its price: a vast blast
 * costs many times a plain blow of the same harm (`chakraWorth`), for what it is to land, so a
 * mind that barely weighs leaned on blasts, and a finisher on a foe who can't get clear went to
 * the wide technique over the heavier one.
 */

const attributes = {
  strength: 10,
  speed: 10,
  stamina: 10,
  chakraControl: 10,
  intellect: 4,
  perception: 10,
  willpower: 10,
  taijutsu: 20,
  ninjutsu: 20,
  genjutsu: 5,
  kenjutsu: 5,
  fuuinjutsu: 5,
};

const blast: CombatTechnique = {
  id: 'blast',
  name: 'Blast',
  discipline: 'ninjutsu',
  reach: ['close', 'mid', 'far'],
  effects: [{ verb: 'area', power: 20, size: 'vast' }],
  chakraCost: 5,
  rank: 'C',
};
const blow: CombatTechnique = {
  id: 'blow',
  name: 'Blow',
  discipline: 'taijutsu',
  effects: [{ verb: 'damage', power: 20 }],
  chakraCost: 5,
  rank: 'C',
};
const smash: CombatTechnique = {
  ...blow,
  id: 'smash',
  name: 'Smash',
  effects: [{ verb: 'damage', power: 30 }],
};

const setup = (id: string, techniques: CombatTechnique[]): CombatantSetup => ({
  id,
  name: id,
  attributes,
  health: 100,
  maxHealth: 100,
  chakra: 500,
  maxChakra: 500,
  techniques,
});

function pair(techniques: CombatTechnique[]): [PlanFighter, PlanFighter] {
  const [self, foe] = initialFighters({
    player: setup('foe', []),
    allies: [],
    enemies: [setup('dull', techniques)],
    canFlee: true,
  });
  const slots = plainSlots(techniques.map((t) => `jutsu:${t.id}`));
  return [{ ...foe!, loadout: { close: slots, mid: slots, far: slots } }, self!];
}

describe('what instinct reaches for', () => {
  it('weighs a vast blast and a plain blow of the same harm alike, whatever their price', () => {
    expect(chakraWorth(blast)).toBeGreaterThan(chakraWorth(blow) * 5);
    const [dull] = pair([blast, blow]);
    const cards = [blast, blow].map((technique) => ({ kind: 'jutsu', technique }) as const);
    const picked = weighted(dull, cards, createRng(1), { band: 'close', foe: undefined });
    const [a, b] = picked!.odds.map((o) => o.share);
    expect(a).toBeCloseTo(b!, 5);
  });

  it('finishes an open foe with the heaviest blow, not the priciest', () => {
    expect(chakraWorth(blast)).toBeGreaterThan(chakraWorth(smash));
    const [dull, foe] = pair([blast, smash]);
    const dazed = { ...foe, stunned: 1 };
    const moment = { band: 'close', foe: dazed, fighters: [dull, dazed], exchange: 1 } as const;
    const choice = chooseWhy(dull, moment, createRng(1));
    expect(choice.why).toBe('finisher');
    expect(choice.card).toEqual({ kind: 'jutsu', technique: smash });
  });

  it('finishes an open foe with the finisher a paced fighter keeps chakra for', () => {
    const [dull, foe] = pair([blow, blast, smash]);
    const dazed = { ...foe, stunned: 1 };
    const moment = { band: 'close', foe: dazed, fighters: [dull, dazed], exchange: 1 } as const;
    const choice = chooseWhy(dull, moment, createRng(1));
    expect(choice.why).toBe('finisher');
    const picked = choice.card.kind === 'jutsu' ? choice.card.technique.id : null;
    expect(picked).toBe(fighterModel(dull).finishers[0]);
  });
});
