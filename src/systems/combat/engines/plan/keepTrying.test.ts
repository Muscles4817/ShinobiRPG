import type { CombatantSetup, CombatTechnique } from '../../contract';
import { keepTryingOptions } from './keepTryingTable';
import { GIVE_UP_AFTER, givenUp, noteLostSteps, suggestedKeepTrying, triesNow } from './keepTrying';
import { initialFighters, plainSlots, type PlanFighter } from './state';

/** How hard to keep trying to get where you fight: the three ways, and the one suggested. */

const attributes = {
  strength: 10,
  speed: 10,
  stamina: 10,
  chakraControl: 10,
  intellect: 10,
  perception: 10,
  willpower: 10,
  taijutsu: 10,
  ninjutsu: 10,
  genjutsu: 10,
  kenjutsu: 10,
  fuuinjutsu: 10,
};

const setup = (id: string): CombatantSetup => ({
  id,
  name: id,
  attributes,
  health: 100,
  maxHealth: 100,
  chakra: 30,
  maxChakra: 30,
  techniques: [],
});

const [you, foe] = initialFighters({
  player: setup('you'),
  allies: [],
  enemies: [setup('foe')],
  canFlee: true,
});

const wanting = (over: Partial<PlanFighter>): PlanFighter => ({
  ...you!,
  keepAt: 'far',
  loadout: { close: plainSlots(['strike']), mid: [], far: [] },
  ...over,
});

describe('keeping trying', () => {
  it('suggests going while the odds are fair when the plan works from elsewhere, else always', () => {
    expect(suggestedKeepTrying(wanting({})).way).toBe('odds');
    const nothing = wanting({ loadout: { close: [], mid: [], far: plainSlots(['throw']) } });
    expect(suggestedKeepTrying(nothing).way).toBe('always');
  });

  it('tries by the way chosen', () => {
    const at = { exchange: 1, foes: [foe!] };
    expect(triesNow(wanting({ keepTrying: 'always' }), { ...at, odds: 0.1 })).toBe(true);
    expect(triesNow(wanting({ keepTrying: 'odds' }), { ...at, odds: 0.3 })).toBe(false);
    expect(triesNow(wanting({ keepTrying: 'odds' }), { ...at, odds: 0.6 })).toBe(true);
    expect(triesNow(wanting({ keepTrying: 'clear' }), at)).toBe(false);
    expect(
      triesNow(wanting({ keepTrying: 'clear' }), { ...at, foes: [{ ...foe!, stunned: 1 }] }),
    ).toBe(true);
  });

  it('offers the choice only with somewhere to get to, and warns when nothing clears the way', () => {
    expect(keepTryingOptions(you!, 'mid')).toEqual([]);
    const options = keepTryingOptions(wanting({}), 'mid');
    expect(options.map((o) => o.label)).toEqual([
      'When the odds are fair',
      'Every exchange',
      'Only when the way is clear',
    ]);
    expect(options.find((o) => o.selected)?.detail).toMatch(/Suggested/);
    expect(options.at(-1)?.detail).toMatch(/might never go/);
  });
});

describe('giving up on getting there', () => {
  // Wanting to be up close from far off, with shuriken to throw from where they stand.
  const shuriken: CombatTechnique = {
    id: 'shuriken',
    name: 'Shuriken Jutsu',
    discipline: 'taijutsu',
    reach: ['mid', 'far'],
    effects: [{ verb: 'damage', power: 8 }],
    chakraCost: 3,
  };
  const closer = (over: Partial<PlanFighter> = {}): PlanFighter =>
    wanting({
      keepAt: 'close',
      techniques: [shuriken],
      loadout: { close: [], mid: [], far: plainSlots(['jutsu:shuriken']) },
      ...over,
    });
  const stepIn = { kind: 'step', direction: 'in' } as const;
  const lose = (f: PlanFighter) => noteLostSteps(f, stepIn, { band: 'far', moved: false });

  it('counts steps towards where they fight lost running, and starts over once moved', () => {
    const twice = lose(lose(closer()));
    expect(twice.lostSteps).toEqual({ count: 2, at: 'far' });
    expect(noteLostSteps(twice, stepIn, { band: 'far', moved: true }).lostSteps).toBeUndefined();
    // A throw in between doesn't start them over: they still stand where they lost them.
    const thrown = noteLostSteps(twice, { kind: 'throw' }, { band: 'far', moved: false });
    expect(thrown.lostSteps).toEqual({ count: 2, at: 'far' });
  });

  it('gives up after losing three running, and fights from where they stand', () => {
    const at = { exchange: 1, foes: [foe!], band: 'far' as const };
    const lost = lose(lose(lose(closer())));
    expect(GIVE_UP_AFTER).toBe(3);
    expect(givenUp(lose(lose(closer())), 'far')).toBe(false);
    expect(givenUp(lost, 'far')).toBe(true);
    expect(triesNow(lost, at)).toBe(false);
    // Moved elsewhere by the fight, it is a new situation: they try again.
    expect(triesNow(lost, { ...at, band: 'mid' })).toBe(true);
    // Their own choice to keep trying every exchange is kept to.
    expect(triesNow({ ...lost, keepTrying: 'always' }, at)).toBe(true);
    // With nothing worth doing from here (fists alone), there is nothing to give up for.
    const fists = lose(lose(lose(closer({ techniques: [], loadout: wanting({}).loadout }))));
    expect(givenUp(fists, 'far')).toBe(false);
  });
});
