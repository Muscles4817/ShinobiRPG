import type { CombatantSetup, CombatTechnique } from '../../contract';
import { keepTryingOptions } from './keepTryingTable';
import {
  chargesStopped,
  GIVE_UP_AFTER,
  givenUp,
  noteLostSteps,
  stillPlayed,
  suggestedKeepTrying,
  triesNow,
} from './keepTrying';
import { goalOf } from './goal';
import { improvise, makingFor } from './stepping';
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
    const at = { exchange: 1, foes: [foe!], band: 'close' as const };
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
    expect(twice.lostSteps).toEqual({ count: 2, at: 'far', goal: 'close' });
    expect(noteLostSteps(twice, stepIn, { band: 'far', moved: true }).lostSteps).toBeUndefined();
    // A throw in between doesn't start them over: they still stand where they lost them.
    const thrown = noteLostSteps(twice, { kind: 'throw' }, { band: 'far', moved: false });
    expect(thrown.lostSteps).toEqual({ count: 2, at: 'far', goal: 'close' });
  });

  it('gives up after losing three running, and fights from where they stand', () => {
    const at = { exchange: 1, foes: [foe!], band: 'far' as const };
    const lost = lose(lose(lose(closer())));
    expect(GIVE_UP_AFTER).toBe(3);
    expect(givenUp(lose(lose(closer())), 'far')).toBe(false);
    expect(givenUp(lost, 'far')).toBe(true);
    expect(triesNow(lost, at)).toBe(false);
    // Instinct asks the same: it makes for there no more from here (`makingFor`).
    expect(makingFor(lose(lose(closer())), 'far')).toEqual(stepIn);
    expect(makingFor(lost, 'far')).toBeNull();
    // Moved elsewhere by the fight, it is a new situation: they try again.
    expect(triesNow(lost, { ...at, band: 'mid' })).toBe(true);
    // Their own choice to keep trying every exchange is kept to.
    expect(triesNow({ ...lost, keepTrying: 'always' }, at)).toBe(true);
    // With nothing worth doing from here (fists alone), there is nothing to give up for.
    const fists = lose(lose(lose(closer({ techniques: [], loadout: wanting({}).loadout }))));
    expect(givenUp(fists, 'far')).toBe(false);
  });

  it('never gives up for a distance their plan doesn’t fight from, or barely does', () => {
    // A heavy blow up close, and shuriken in the kit: worth little beside it.
    const smash: CombatTechnique = {
      id: 'smash',
      name: 'Smash',
      discipline: 'taijutsu',
      effects: [{ verb: 'damage', power: 40 }],
      chakraCost: 6,
    };
    const brawler = closer({
      techniques: [smash, shuriken],
      loadout: { close: plainSlots(['jutsu:smash']), mid: [], far: plainSlots(['throw']) },
    });
    expect(givenUp(lose(lose(lose(brawler))), 'far')).toBe(false);
    // The shuriken in the kit but not slotted at far: their plan has nothing to fight from there.
    const unslotted = closer({ loadout: { close: [], mid: [], far: plainSlots(['throw']) } });
    expect(givenUp(lose(lose(lose(unslotted))), 'far')).toBe(false);
  });

  it('starts over once they make for somewhere else (a re-plan, a draft)', () => {
    const lost = lose(lose(lose(closer())));
    expect(givenUp(lost, 'far')).toBe(true);
    const replanned = { ...lost, keepAt: 'mid' as const };
    expect(givenUp(replanned, 'far')).toBe(false);
    // The next try is counted afresh, towards where they now make for.
    expect(lose(replanned).lostSteps).toEqual({ count: 1, at: 'far', goal: 'mid' });
  });

  it('gives up on the home their model reads as on one their plan sets: one goal', () => {
    // Bug: with no distance set, the step home improvised for want of anything slotted asked
    // whether they had given up, but lost steps were counted only towards a set distance, so
    // they never had: a fighter kited at far stepped in, and lost, every exchange.
    const kick: CombatTechnique = {
      id: 'kick',
      name: 'Kick',
      discipline: 'taijutsu',
      effects: [{ verb: 'damage', power: 12 }],
      chakraCost: 3,
    };
    const { keepAt: _set, ...unset } = closer({ techniques: [kick, shuriken] });
    expect(goalOf(unset)).toEqual({ band: 'close', set: false });
    const lost = lose(lose(lose(unset)));
    expect(lost.lostSteps).toEqual({ count: 3, at: 'far', goal: 'close' });
    expect(givenUp(lost, 'far')).toBe(true);
    expect(improvise(lose(lose(unset)), 'far')).toEqual(stepIn);
    expect(improvise(lost, 'far')).not.toEqual(stepIn);
  });

  it('counts an entry stopped by a hold-off as a try lost', () => {
    const kick: CombatTechnique = {
      id: 'kick',
      name: 'Flying Kick',
      discipline: 'taijutsu',
      reach: ['close', 'mid'],
      effects: [
        { verb: 'move', to: 'close', power: 6 },
        { verb: 'damage', power: 14 },
      ],
      chakraCost: 6,
    };
    const charger = closer({ techniques: [kick, shuriken] });
    const charged = noteLostSteps(
      charger,
      { kind: 'jutsu', technique: kick },
      {
        band: 'mid',
        moved: false,
      },
    );
    expect(charged.lostSteps).toEqual({ count: 1, at: 'mid', goal: 'close' });
    // Given up on getting in from there, they charge no more than they step.
    const lostAtMid = (f: PlanFighter) =>
      noteLostSteps(f, { kind: 'jutsu', technique: kick }, { band: 'mid', moved: false });
    const midShuriken = { close: [], mid: plainSlots(['jutsu:shuriken']), far: [] };
    const gaveUp = lostAtMid(lostAtMid(lostAtMid(closer({ ...charger, loadout: midShuriken }))));
    expect(givenUp(gaveUp, 'mid')).toBe(true);
    // A foe or a teammate charges no more; the player's own plan stays theirs (`ownPlan`).
    const { ownPlan: _theirPlan, ...minded } = gaveUp;
    expect(stillPlayed(minded, { kind: 'jutsu', technique: kick }, 'mid')).toBe(false);
    expect(stillPlayed(minded, { kind: 'jutsu', technique: shuriken }, 'mid')).toBe(true);
    expect(gaveUp.ownPlan).toBe(true);
    expect(stillPlayed(gaveUp, { kind: 'jutsu', technique: kick }, 'mid')).toBe(true);
    expect(chargesStopped(minded, 'mid')).toBe(true);
    expect(chargesStopped(gaveUp, 'mid')).toBe(false);
  });
});
