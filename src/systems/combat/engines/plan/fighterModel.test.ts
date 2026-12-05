import type { CombatantSetup, CombatTechnique } from '../../contract';
import { defaultLoadout, defaultReadiness } from './defaults';
import { empowerSelf } from './empower';
import { fighterModel } from './fighterModel';
import { landsAt } from './goal';
import { withSetUps } from './legacy';
import { identityOf } from './mind';
import { plannedPlay } from './priority';
import { initialFighters, type PlanFighter, type PlanState, type Round } from './state';
import { cardWorth } from './worth';

/**
 * One model of how a fighter fights (`fighterModel.ts`), read from what every card does. The kit
 * below is a Gentle Fist fighter's as the naruto pack writes it, in miniature: a wide palm that
 * reaches mid as well as close (its one effect the strongest on paper), a flurry whose damage
 * leads with a small number but which seals and drains as well, and shuriken that name their reach.
 */

const attributes = {
  strength: 9,
  speed: 12,
  stamina: 9,
  chakraControl: 14,
  intellect: 12,
  perception: 18,
  willpower: 11,
  taijutsu: 15,
  ninjutsu: 7,
  genjutsu: 6,
  kenjutsu: 6,
  fuuinjutsu: 6,
};

const wall: CombatTechnique = {
  id: 'wall',
  name: 'Wall Palm',
  discipline: 'taijutsu',
  moulded: true,
  reach: ['close', 'mid'],
  effects: [
    { verb: 'area', power: 14, size: 'wide' },
    { verb: 'knock', power: 8, to: 'mid' },
  ],
  chakraCost: 14,
  rank: 'C',
};
const palms: CombatTechnique = {
  id: 'palms',
  name: 'Sixty-Four Palms',
  discipline: 'taijutsu',
  moulded: true,
  effects: [
    { verb: 'damage', power: 12, hits: 4 },
    { verb: 'seal', power: 14 },
    { verb: 'drain', power: 8 },
  ],
  chakraCost: 10,
  rank: 'C',
};
const shuriken: CombatTechnique = {
  id: 'shuriken',
  name: 'Shuriken Jutsu',
  discipline: 'taijutsu',
  reach: ['mid', 'far'],
  effects: [{ verb: 'damage', power: 8 }],
  chakraCost: 3,
  rank: 'E',
};

function setup(id: string, over: Partial<CombatantSetup> = {}): CombatantSetup {
  return {
    id,
    name: id,
    attributes,
    health: 100,
    maxHealth: 100,
    chakra: 94,
    maxChakra: 94,
    techniques: [wall, palms, shuriken],
    traits: ['brawler'],
    ...over,
  };
}

function fighters(over: Partial<CombatantSetup> = {}): PlanFighter[] {
  const foe = setup('foe', { traits: [], techniques: [shuriken] });
  return initialFighters({
    player: setup('hero', over),
    allies: [],
    enemies: [foe],
    canFlee: true,
  });
}

function planned(f: PlanFighter): PlanFighter {
  return { ...f, loadout: defaultLoadout(f), ...defaultReadiness(f) };
}

function roundAt(all: PlanFighter[], range: Round['range']): Round {
  return { number: 1, fighters: all, range, story: [], seen: {}, intents: {} };
}

describe('the fighter model', () => {
  it('reads a brawler home up close, and makes for it', () => {
    const [hero] = fighters();
    const model = fighterModel(hero!);
    expect(model.home).toBe('close');
    // It leans close too, so it holds no one off (`zoning.ts`).
    expect(model.lean).toBe('close');
    expect(defaultReadiness(hero!).holdOff).toEqual({ close: null, mid: null, far: null });
    expect(model.makesForHome).toBe(true);
    expect(defaultReadiness(hero!).keepAt).toBe('close');
    // The mind and the planner read the same home.
    expect(identityOf(hero!).range).toBe('close');
  });

  it('a brawler at mid with shuriken slotted still makes for close', () => {
    const [hero, foe] = fighters();
    const ready = planned(hero!);
    expect(ready.loadout.mid.map((s) => s.card)).toContain('jutsu:shuriken');
    expect(plannedPlay(ready, roundAt([ready, foe!], 'mid')).card).toEqual({
      kind: 'step',
      direction: 'in',
    });
  });

  it('lands a move that names nowhere at the home it reads, not the lean', () => {
    // An archer's kit leans far, but the one blow worth throwing is up close: home is close, and
    // a body flicker with nowhere named took them far, away from it, before footwork read the home.
    const smash: CombatTechnique = {
      id: 'smash',
      name: 'Smash',
      discipline: 'taijutsu',
      reach: ['close'],
      effects: [{ verb: 'damage', power: 40 }],
      chakraCost: 8,
      rank: 'C',
    };
    const flicker: CombatTechnique = {
      id: 'flicker',
      name: 'Flicker',
      discipline: 'ninjutsu',
      effects: [{ verb: 'move', power: 6 }],
      chakraCost: 4,
      rank: 'E',
    };
    const [hero] = fighters({ traits: ['archer'], techniques: [smash, shuriken, flicker] });
    const model = fighterModel(hero!);
    expect(model.lean).toBe('far');
    expect(model.home).toBe('close');
    expect(landsAt(hero!, flicker)).toBe('close');
    // A distance their plan keeps is where they make for, and where a flicker takes them.
    expect(landsAt({ ...hero!, keepAt: 'far' }, flicker)).toBe('far');
  });

  it('weighs every effect of a card, not its first: the flurry that seals and drains leads', () => {
    const [hero] = fighters();
    const model = fighterModel(hero!);
    expect(model.signature[0]).toBe('palms');
    expect(model.finishers[0]).toBe('palms');
  });

  it('never makes for anywhere with no attack worth anything there (an archer with no kit)', () => {
    const [hero] = fighters({ traits: ['archer'], techniques: [] });
    const model = fighterModel(hero!);
    expect(model.atBand).toEqual({ close: 0, mid: 0, far: 0 });
    expect(model.makesForHome).toBe(false);
  });

  it('keeps as finishers only what a full tank pays for', () => {
    const [hero] = fighters({ chakra: 12, maxChakra: 12 });
    const model = fighterModel(hero!);
    expect(model.finishers).not.toContain('palms');
    expect(model.finishers).not.toContain('wall');
  });

  // The invariant: the model is the kit and body's alone, whenever and wherever it is read.
  it('is the same mid-fight, and after a round trip through a save or the worker', () => {
    const [hero] = fighters();
    const fresh = fighterModel(hero!);
    const worn: PlanFighter = {
      ...hero!,
      health: 30,
      chakra: 5,
      breath: 1,
      stunned: 1,
      openUntil: 3,
      uses: { palms: 6, wall: 6, shuriken: 6 },
      hidden: true,
    };
    // A copy, as a reload or the worker's structured clone makes, with its own techniques array.
    const copied = JSON.parse(JSON.stringify(worn)) as PlanFighter; // a test's own round trip
    expect(fighterModel(copied)).toEqual(fresh);
    expect(fighterModel(worn)).toEqual(fresh);
  });

  it('is the same while an empower, a shroud, a sap or a Sense has changed their stats and gifts', () => {
    const [hero] = fighters();
    const fresh = fighterModel(hero!);
    // What the fight writes on the live body (`empower.ts`, `shrouds.ts`, `lingering.ts`,
    // `sight.ts`): ninjutsu and speed lifted far past taijutsu, insight from a Sense.
    const changed: PlanFighter = {
      ...hero!,
      techniques: [...hero!.techniques], // a fresh array, so nothing is read from the cache
      attributes: { ...attributes, ninjutsu: 40, speed: 30, taijutsu: 4 },
      perks: [...hero!.perks, 'insight'],
    };
    expect(fighterModel(changed)).toEqual(fresh);
    expect(fighterModel(JSON.parse(JSON.stringify(changed)) as PlanFighter)).toEqual(fresh);
  });

  it('is the same once a real empower holds', () => {
    const [hero, foe] = fighters();
    const fresh = fighterModel(hero!);
    const effect = { verb: 'empower', power: 12, boosts: ['taijutsu', 'speed'] } as const;
    const boost: CombatTechnique = {
      id: 'boost',
      name: 'Boost',
      discipline: 'taijutsu',
      effects: [effect],
      chakraCost: 5,
      rank: 'C',
    };
    const after = empowerSelf(roundAt([hero!, foe!], 'close'), hero!, { technique: boost, effect });
    const lifted = after.fighters.find((f) => f.id === hero!.id)!;
    expect(lifted.attributes).not.toEqual(hero!.attributes);
    const reloaded = JSON.parse(JSON.stringify(lifted)) as PlanFighter; // a fresh kit array
    expect(fighterModel(reloaded)).toEqual(fresh);
  });

  it('holds for a fighter from a fight saved before the body as set up was kept', () => {
    const [hero, foe] = fighters();
    const fresh = fighterModel(hero!);
    // As a fight saved before `setUp` comes back: no set-up body on anyone.
    const { setUp: _kept, ...saved } = JSON.parse(JSON.stringify(hero)) as PlanFighter; // a save
    const old = { phase: 'loadout', fighters: [saved, foe!] } as unknown as PlanState; // a save
    const loaded = withSetUps(old).fighters[0]!;
    expect(loaded.setUp).toEqual({ attributes: hero!.attributes, perks: hero!.perks });
    // Lifted by an empower once loaded, they are who they were when the fight came back.
    const lifted = { ...loaded, attributes: { ...attributes, ninjutsu: 40, taijutsu: 4 } };
    expect(fighterModel(lifted)).toEqual(fresh);
  });

  it('reads what a card does, never the risk of the equal crowding its seals', () => {
    // A cast made with hand signs, up close: a crowder could break it (`crowding.ts`).
    const burst: CombatTechnique = {
      id: 'burst',
      name: 'Burst',
      discipline: 'ninjutsu',
      reach: ['close', 'mid'],
      effects: [{ verb: 'damage', power: 30 }],
      chakraCost: 10,
      rank: 'C',
    };
    const [hero] = fighters({
      traits: [],
      techniques: [burst],
      attributes: { ...attributes, ninjutsu: 30 },
    });
    // Seals can come apart up close in this fight (`trialShape.ts`).
    const self = { ...hero!, crowdable: true as const };
    const equal = { ...self, id: 'equal', side: 'enemy' as const, isPlayer: false, perks: [] };
    const card = { kind: 'jutsu', technique: burst } as const;
    const at = { band: 'close', fighters: [self, equal] } as const;
    const crowded = cardWorth(self, equal, card, at) ?? 0;
    const clear = cardWorth(self, equal, card, { ...at, crowding: false }) ?? 0;
    expect(crowded).toBeLessThan(clear);
    expect(fighterModel(self).atBand.close).toBe(clear);
  });
});
