import { linesOf } from '@/test/fightLines';
import { createRng } from '@/core';

import type { CombatantSetup, CombatTechnique } from '../../contract';
import { defaultLoadout } from './defaults';
import { plannedPlay } from './priority';
import { useJutsu } from './jutsu';
import { charge } from './steps';
import { initialFighters, type PlanFighter, type Round } from './state';
import { isEntry } from './attacking';

/** Closing in: readying the charge, entries, and the holder's fire told as theirs. */

const attributes = {
  strength: 20,
  speed: 20,
  stamina: 20,
  chakraControl: 10,
  intellect: 20,
  perception: 10,
  willpower: 10,
  taijutsu: 20,
  ninjutsu: 30,
  genjutsu: 10,
  kenjutsu: 10,
  fuuinjutsu: 10,
};

const entry: CombatTechnique = {
  id: 'entry',
  name: 'Flying Kick',
  discipline: 'taijutsu',
  reach: ['close', 'mid'],
  effects: [
    { verb: 'move', to: 'close', power: 6 },
    { verb: 'break', power: 14 },
  ],
  chakraCost: 6,
};
const gate: CombatTechnique = {
  id: 'gate',
  name: 'Gate',
  discipline: 'taijutsu',
  effects: [{ verb: 'empower', power: 12, boosts: ['speed'] }],
  chakraCost: 8,
};
const storm: CombatTechnique = {
  id: 'storm',
  name: 'Storm',
  discipline: 'ninjutsu',
  reach: ['close', 'mid'],
  effects: [{ verb: 'area', power: 18, size: 'wide' }],
  chakraCost: 10,
};

function setup(id: string, overrides: Partial<CombatantSetup> = {}): CombatantSetup {
  return {
    id,
    name: id,
    attributes,
    health: 100,
    maxHealth: 100,
    chakra: 60,
    maxChakra: 60,
    techniques: [],
    ...overrides,
  };
}

function atMid(holds: boolean): Round {
  const fighters = initialFighters({
    player: setup('brawler', { techniques: [entry, gate], traits: ['brawler'] }),
    allies: [],
    // A wide storm costs what it does: its caster carries a deep well.
    enemies: [setup('caster', { techniques: [storm], chakra: 200, maxChakra: 200 })],
    canFlee: true,
  }).map((f): PlanFighter => {
    if (f.id === 'caster')
      return holds ? { ...f, holdOff: { close: null, mid: 'jutsu:storm', far: null } } : f;
    return { ...f, keepAt: 'close', loadout: defaultLoadout(f, []) };
  });
  return { number: 1, fighters, range: 'mid', story: [], seen: {}, intents: {} };
}

describe('closing in', () => {
  it('a brawler’s plan for range readies the charge and goes in with an entry', () => {
    const [brawler] = atMid(false).fighters;
    const mid = brawler!.loadout.mid.map((s) => s.card);
    expect(mid).toEqual(expect.arrayContaining(['jutsu:gate', 'jutsu:entry']));
    expect(isEntry(brawler!, { kind: 'jutsu', technique: entry }, 'mid')).toBe(true);
    expect(isEntry(brawler!, { kind: 'jutsu', technique: entry }, 'close')).toBe(false);
  });

  it('powers up before the charge rather than stepping in cold', () => {
    const round = atMid(false);
    const play = plannedPlay(round.fighters[0]!, round);
    expect(play.card).toMatchObject({ kind: 'jutsu', technique: { id: 'gate' } });
  });

  it('once powered up, charges with the entry instead of a plain step', () => {
    const round = atMid(false);
    const [brawler, caster] = round.fighters;
    const empowered = {
      ...brawler!,
      empowered: { techniqueId: 'gate', added: {}, until: 9, healthPerExchange: 0 },
    };
    const play = plannedPlay(empowered, { ...round, fighters: [empowered, caster!] });
    expect(play.card).toMatchObject({ kind: 'jutsu', technique: { id: 'entry' } });
  });

  it('a charge stopped by a hold-off is told first, costs its breath, and the fire is the holder’s', () => {
    const stopped = Array.from({ length: 30 }, (_, i) => {
      const round = atMid(true);
      const [brawler, caster] = round.fighters;
      const turn = { actor: brawler!, target: caster, rng: createRng(i + 1) };
      return charge(round, turn, { kind: 'jutsu', technique: entry });
    }).find((c) => c.stopped);
    expect(stopped).toBeDefined();
    const lines = linesOf(stopped!.round.story);
    expect(lines[0]?.text).toMatch(/Flying Kick/);
    expect(lines.slice(1).every((l) => l.actor === 'caster')).toBe(true);
    expect(lines.some((l) => /too wide to slip|no gap in/.test(l.text))).toBe(true);
    // A flying kick is a body move: it spends breath, not chakra (`rules/breath.ts`).
    expect(stopped!.round.fighters[0]!.breath).toBeDefined();
  });

  it('a guarded entry comes in braced and rolls on through the hold-off', () => {
    const tank: CombatTechnique = { ...entry, id: 'tank', name: 'Tank', guarded: true };
    const charged = Array.from({ length: 30 }, (_, i) => {
      const round = atMid(true);
      const [brawler, caster] = round.fighters;
      const turn = { actor: brawler!, target: caster, rng: createRng(i + 1) };
      return charge(round, turn, { kind: 'jutsu', technique: tank });
    });
    expect(charged.every((c) => !c.stopped)).toBe(true);
    expect(charged.every((c) => c.round.fighters[0]!.committed === 'brace')).toBe(true);
  });

  it('announces a charge that came through the fire as the fight stood before it', () => {
    // Hurt by the shot it came through, the charger is told reaching for the entry as they were
    // before it, as the shot is told after the announcement (`Turn.announcedAmong`).
    const claimsLow = (announced: boolean) =>
      Array.from({ length: 20 }, (_, i) => {
        const start = atMid(false);
        const [fresh, caster] = start.fighters;
        const hurt = { ...fresh!, health: 10 };
        const round = { ...start, number: 2, fighters: [hurt, caster!] };
        const turn = {
          actor: hurt,
          target: caster,
          rng: createRng(i + 1),
          ...(announced ? { announcedAmong: start.fighters } : {}),
        };
        // The announcement: what follows is told after the shot, hurt as they are by then.
        const [announcement] = linesOf(useJutsu(round, turn, entry).story);
        return announcement?.claims?.low?.who === 'brawler';
      }).some(Boolean);
    expect(claimsLow(false)).toBe(true);
    expect(claimsLow(true)).toBe(false);
  });
});
