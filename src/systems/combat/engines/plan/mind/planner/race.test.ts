import type { CombatantSetup } from '../../../../contract';
import { initialFighters, type PlanFighter, type PlanState } from '../../state';
import { healthLost } from './race';

/** The race a look ahead is scored on (`race.ts`), body by body as summons come and go. */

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

describe('the race, body by body', () => {
  it('counts a summon arriving as no healing', () => {
    const lost = healthLost(state([hero, foe]), state([hero, foe, toad(100)]), PLAYER);
    expect(lost).toBe(0);
  });

  it('counts what a summon takes after it arrives', () => {
    const lost = healthLost(state([hero, foe]), state([hero, foe, toad(70)]), PLAYER);
    expect(lost).toBe(30);
  });

  it('counts a summon sent home as no harm', () => {
    const home: PlanFighter = {
      ...hero,
      summonFates: { toad: 'sent-home' },
      summonShares: { toad: 0.6 },
    };
    const lost = healthLost(state([hero, foe, toad(60)]), state([home, foe]), PLAYER);
    expect(lost).toBe(0);
  });

  it('counts a summon beaten and gone as lost whole', () => {
    const beaten: PlanFighter = {
      ...hero,
      summonFates: { toad: 'fell' },
      summonShares: { toad: 0 },
      summonsLost: ['toad'],
    };
    const lost = healthLost(state([hero, foe, toad(60)]), state([beaten, foe]), PLAYER);
    expect(lost).toBe(60);
  });

  it('counts a fighter hurt as before', () => {
    const lost = healthLost(state([hero, foe]), state([{ ...hero, health: 75 }, foe]), PLAYER);
    expect(lost).toBe(25);
  });
});
