import type { CombatantSetup } from '../../../../contract';
import { initialFighters, type PlanFighter, type PlanState } from '../../state';
import { healthLost } from './race';

/** The race a planning mind weighs (`race.ts`), as the bear sees it: dealt against taken. */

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

const setup = (id: string, maxHealth: number): CombatantSetup => ({
  id,
  name: id,
  attributes,
  health: maxHealth,
  maxHealth,
  chakra: 50,
  maxChakra: 50,
  techniques: [],
});

function fight(bear: { health: number; max: number }, human: number): PlanState {
  const fighters = initialFighters({
    player: setup('hero', 100),
    allies: [],
    enemies: [setup('bear', bear.max)],
    canFlee: false,
  }).map((f): PlanFighter =>
    f.id === 'bear' ? { ...f, health: bear.health, maxHealth: bear.max } : { ...f, health: human },
  );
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

const race = (start: PlanState, end: PlanState) =>
  healthLost(start, end, false) - healthLost(start, end, true);

describe('the race a planning mind weighs', () => {
  // A huge beast's 170 points are its whole life, as a human's 100 are. Counted point for point,
  // the thinking moss-backed bear's heals weighed nearly twice what they meant, and it mended
  // where it should have struck (the bestiary bench, thinking).
  it('reads a big body’s health as a share of its own', () => {
    const start = fight({ health: 102, max: 170 }, 100);
    // Mending a fifth of its body is worth as much as taking a fifth of a human's.
    const healed = race(start, fight({ health: 136, max: 170 }, 100));
    const struck = race(start, fight({ health: 102, max: 170 }, 80));
    expect(healed).toBeCloseTo(struck);
  });

  // A half-size companion is half a body: a hit on it must never weigh more than one on a person.
  it('weighs a small body’s health point for point', () => {
    const start = fight({ health: 50, max: 50 }, 100);
    const onSmall = race(start, fight({ health: 30, max: 50 }, 100));
    const onHuman = race(start, fight({ health: 50, max: 50 }, 80));
    expect(onSmall).toBeCloseTo(-onHuman);
  });

  it('weighs human bodies point for point', () => {
    const start = fight({ health: 100, max: 100 }, 100);
    expect(race(start, fight({ health: 90, max: 100 }, 70))).toBeCloseTo(20);
  });
});
