import type { CombatantSetup, CombatTechnique } from '../../contract';
import { defaultLoadout, defaultReadiness } from './defaults';
import { fighterModel } from './fighterModel';
import { identityOf } from './mind';
import { plannedPlay } from './priority';
import { initialFighters, type PlanFighter, type Round } from './state';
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
  description: 'A practised flick of the wrist.',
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

  it('weighs every effect of a card, not its first: the flurry that seals and drains leads', () => {
    const [hero] = fighters();
    const model = fighterModel(hero!);
    expect(model.signature[0]).toBe('palms');
    expect(model.finishers[0]).toBe('palms');
  });

  it('keeps as finishers only what a full tank pays for', () => {
    const [hero] = fighters({ chakra: 12, maxChakra: 12 });
    const model = fighterModel(hero!);
    expect(model.finishers).not.toContain('palms');
    expect(model.finishers).not.toContain('wall');
  });

  it('is read once for a body and kept', () => {
    const [hero] = fighters();
    expect(fighterModel({ ...hero!, health: 10 })).toBe(fighterModel(hero!));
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
