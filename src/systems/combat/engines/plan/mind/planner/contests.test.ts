import type { CombatantSetup } from '../../../../contract';
import { initialFighters, type PlanFighter, type PlanState } from '../../state';
import { groundGained } from './ground';
import { knowledgeGained } from './knowledge';
import { outlookGained } from './outlook';
import { ENDED } from './sides';
import { threatGained } from './threats';

/**
 * The ground (`ground.ts`), knowledge (`knowledge.ts`), threats (`threats.ts`) and outlook
 * (`outlook.ts`) terms.
 */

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
  traits: id === 'hero' ? ['brawler'] : [],
});

const [hero, foe] = initialFighters({
  player: setup('hero'),
  allies: [],
  enemies: [setup('foe')],
  canFlee: false,
}) as [PlanFighter, PlanFighter];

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

const at = (s: PlanState, range: PlanState['range']): PlanState => ({ ...s, range });

describe('the ground and knowledge contests', () => {
  it('counts a brawler standing up close as reach gained', () => {
    const start = at(state([hero, foe]), 'far');
    expect(groundGained(start, at(start, 'close'), PLAYER)).toBeGreaterThan(0);
  });

  it('counts a brawler pushed out to far as reach lost', () => {
    const start = at(state([hero, foe]), 'close');
    expect(groundGained(start, at(start, 'far'), PLAYER)).toBeLessThan(0);
  });

  it('counts a body hidden from every opponent', () => {
    const hid: PlanFighter = { ...hero, hidden: true };
    expect(knowledgeGained(state([hero, foe]), state([hid, foe]), PLAYER)).toBeGreaterThan(0);
  });

  it('counts a card shown as a little known to the other side', () => {
    const start = state([hero, foe]);
    const shown = { ...start, seen: { hero: ['strike'] } };
    expect(knowledgeGained(start, shown, PLAYER)).toBeLessThan(0);
  });

  it('counts a foe brought near falling as a threat held', () => {
    const start = at(state([hero, foe]), 'close');
    const low = at(state([hero, { ...foe, health: 8 }]), 'close');
    expect(threatGained(start, low, PLAYER)).toBeGreaterThan(0);
  });

  it('holds no threat over a foe that can’t be seen', () => {
    const start = at(state([hero, { ...foe, health: 8 }]), 'close');
    const gone = at(state([hero, { ...foe, health: 8, hidden: true }]), 'close');
    expect(threatGained(start, gone, PLAYER)).toBeLessThan(0);
  });

  it('reckons the race turning its way when the foe is worn down', () => {
    const start = at(state([hero, foe]), 'close');
    const worn = at(state([hero, { ...foe, health: 40 }]), 'close');
    expect(outlookGained(start, worn, PLAYER)).toBeGreaterThan(0);
    expect(outlookGained(start, worn, !PLAYER)).toBeLessThan(0);
  });

  it('counts a fight already won as the whole race', () => {
    const start = at(state([hero, foe]), 'close');
    const won: PlanState = { ...start, result: 'victory' };
    const even = outlookGained(start, won, PLAYER);
    expect(even).toBeCloseTo(ENDED * 0.5, 0);
  });
});
