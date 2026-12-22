import type { CombatantSetup } from '../../../../contract';
import { initialFighters, type PlanFighter, type PlanState } from '../../state';
import { standingGained } from './standing';

/** Where a side stands beyond the race (`standing.ts`): what it has left, and its bodies' state. */

const attributes = {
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
};

const setup = (id: string): CombatantSetup => ({
  id,
  name: id,
  attributes,
  health: 100,
  maxHealth: 100,
  chakra: 50,
  maxChakra: 50,
  techniques: [],
});

const [hero, foe] = initialFighters({
  player: setup('hero'),
  allies: [],
  enemies: [setup('foe')],
  canFlee: false,
}) as [PlanFighter, PlanFighter];

const toad = (health: number): PlanFighter => ({
  ...hero,
  id: 'hero~toad',
  summoner: 'hero',
  callId: 'toad',
  health,
});

function state(fighters: readonly PlanFighter[]): PlanState {
  return {
    phase: 'fight',
    round: 1,
    bout: 1,
    exchange: 0,
    fighters,
    range: 'close',
    seen: {},
    intents: {},
    story: [],
    result: null,
    canFlee: false,
  };
}

const PLAYER = false;
const ENEMY = true;

describe('where a side stands beyond the race', () => {
  it('counts a body called as one more fighter, worth more than the chakra it cost', () => {
    const paid: PlanFighter = { ...hero, chakra: hero.chakra - 20 };
    const gained = standingGained(state([hero, foe]), state([paid, foe, toad(100)]), PLAYER);
    expect(gained).toBeGreaterThan(0);
  });

  it('counts chakra kept', () => {
    const spent: PlanFighter = { ...hero, chakra: 0 };
    expect(standingGained(state([hero, foe]), state([spent, foe]), PLAYER)).toBeLessThan(0);
  });

  it('counts a foe left dazed against their side', () => {
    const dazed: PlanFighter = { ...foe, stunned: 1 };
    expect(standingGained(state([hero, foe]), state([hero, dazed]), ENEMY)).toBeLessThan(0);
  });

  it('counts a body fallen as one fighter fewer', () => {
    const fallen: PlanFighter = { ...foe, health: 0 };
    const lost = standingGained(state([hero, foe]), state([hero, fallen]), ENEMY);
    expect(lost).toBeLessThan(-25);
  });

  it('is nothing when nothing changed', () => {
    expect(standingGained(state([hero, foe]), state([hero, foe]), PLAYER)).toBe(0);
  });
});
