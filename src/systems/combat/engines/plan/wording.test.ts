import { describe, expect, it } from 'vitest';

import type { CombatantSetup, CombatTechnique } from '../../contract';
import { DISPEL_CHAKRA } from '../../rules/conditions';
import { COMMIT_BREATH } from '../../rules/commitment';
import type { Card } from './cards';
import { effortOf } from './effort';
import { LEAP_BREATH } from './leap';
import { initialFighters } from './state';
import { cardDetail, cardEffort } from './wording';

const bolt: CombatTechnique = {
  id: 'bolt',
  name: 'Bolt',
  discipline: 'ninjutsu',
  chakraCost: 4,
  effects: [{ verb: 'damage', power: 30 }],
};

function setup(id: string): CombatantSetup {
  const ten = 10;
  return {
    id,
    name: id,
    attributes: {
      strength: ten,
      speed: ten,
      stamina: ten,
      chakraControl: ten,
      intellect: ten,
      perception: ten,
      willpower: ten,
      taijutsu: ten,
      ninjutsu: ten,
      genjutsu: ten,
      kenjutsu: ten,
      fuuinjutsu: ten,
    },
    health: 100,
    maxHealth: 100,
    chakra: 60,
    maxChakra: 60,
    techniques: [bolt],
  };
}

const hero = initialFighters({
  player: setup('hero'),
  allies: [],
  enemies: [setup('foe')],
  canFlee: true,
})[0]!;

describe('cardEffort', () => {
  it('gives each costly card its pool and amount, and free cards none', () => {
    const cases: readonly (readonly [Card, ReturnType<typeof cardEffort>])[] = [
      [{ kind: 'guard' }, null],
      [{ kind: 'dodge' }, null],
      [{ kind: 'strike' }, null],
      [
        { kind: 'dodge', clear: true },
        { pool: 'breath', amount: LEAP_BREATH },
      ],
      [{ kind: 'evade' }, { pool: 'breath', amount: COMMIT_BREATH.evade }],
      [{ kind: 'brace' }, { pool: 'breath', amount: COMMIT_BREATH.brace }],
      [{ kind: 'dispel' }, { pool: 'chakra', amount: DISPEL_CHAKRA }],
      [{ kind: 'jutsu', technique: bolt }, effortOf(hero, bolt)],
    ];
    for (const [card, effort] of cases) expect(cardEffort(card, hero)).toEqual(effort);
  });

  it('keeps the cost out of the words, so it is shown once', () => {
    const cards: readonly Card[] = [
      { kind: 'dodge', clear: true },
      { kind: 'evade' },
      { kind: 'counter', waits: 'blow' },
      { kind: 'dispel' },
      { kind: 'jutsu', technique: bolt },
    ];
    for (const card of cards) expect(cardDetail(card, hero)).not.toMatch(/\d+ (chakra|breath)/);
  });
});
