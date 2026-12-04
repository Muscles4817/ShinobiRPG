import { createRng, type Rng } from '@/core';

import type { CombatantSetup, CombatTechnique } from '../../contract';
import { useJutsu } from './jutsu';
import { react, type Blow } from './react';
import { readOf } from './reads';
import { fighterIn, initialFighters, type PlanFighter, type Round } from './state';

/**
 * How a kept defence fared (`noteFared`), written where each outcome is decided: the share of
 * an attack's harm the defence stopped, once per attack, against the defence that reacted.
 */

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

const ROTATION: CombatTechnique = {
  id: 'rotation',
  name: 'Rotation',
  discipline: 'taijutsu',
  effects: [{ verb: 'substitute', power: 14, spins: true }],
  chakraCost: 6,
};
const SWAP: CombatTechnique = {
  id: 'log',
  name: 'Log',
  discipline: 'ninjutsu',
  effects: [{ verb: 'substitute', power: 8 }],
  chakraCost: 4,
};
const GRASP: CombatTechnique = {
  id: 'grasp',
  name: 'Grasp',
  discipline: 'ninjutsu',
  accuracy: 'sure',
  effects: [
    { verb: 'damage', power: 12 },
    { verb: 'pin', power: 12 },
  ],
  chakraCost: 6,
};
const HAZE: CombatTechnique = {
  id: 'haze',
  name: 'Haze',
  discipline: 'genjutsu',
  effects: [{ verb: 'damage', power: 12 }],
  chakraCost: 4,
};

/** Nothing is slipped: every blow gets as far as the ready defence. */
const NO_LUCK: Rng = { ...createRng(1), chance: () => false, next: () => 0.5 };

function round(kept: string, over: Partial<CombatantSetup> = {}): Round {
  const setup = (id: string, extra: Partial<CombatantSetup> = {}): CombatantSetup => ({
    id,
    name: id,
    attributes,
    health: 100,
    maxHealth: 100,
    chakra: 60,
    maxChakra: 60,
    techniques: [],
    ...extra,
  });
  const fighters = initialFighters({
    player: setup('keeper', { techniques: [ROTATION, SWAP], ...over }),
    allies: [],
    enemies: [setup('foe', { techniques: [GRASP, HAZE] })],
    canFlee: true,
  }).map((f) =>
    f.id === 'keeper' ? { ...f, reactions: { close: kept, mid: kept, far: kept } } : f,
  );
  return { number: 1, fighters, range: 'close', story: [], seen: {}, intents: {} };
}

const keeper = (r: Round): PlanFighter => fighterIn(r, 'keeper')!;
const foe = (r: Round): PlanFighter => fighterIn(r, 'foe')!;
const faredOf = (r: Round, kind: 'guard' | 'swap' | 'spin' | 'dodge') =>
  readOf(r.reads, 'keeper').fared?.close?.[kind];
const blow: Blow = { raw: 20, what: 'fist', dodgeable: false, physical: true, kind: 'blow' };

describe('how a kept defence fared', () => {
  it('a Guard counts the share of the blow it kept out', () => {
    const r = round('guard');
    const hit = react(r, { attacker: foe(r), target: keeper(r), blow, rng: NO_LUCK });
    const fared = faredOf(hit, 'guard');
    expect(fared?.met).toBe(1);
    expect(fared?.stopped).toBeGreaterThan(0);
    expect(fared?.stopped).toBeLessThan(1);
  });

  it('a swap counts a hit it escaped in full, and never a light blow it doesn’t meet', () => {
    const r = round('jutsu:log');
    const escaped = react(r, { attacker: foe(r), target: keeper(r), blow, rng: NO_LUCK });
    expect(faredOf(escaped, 'swap')).toEqual({ met: 1, stopped: 1 });
    const light = { ...blow, light: true as const };
    const volley = react(r, { attacker: foe(r), target: keeper(r), blow: light, rng: NO_LUCK });
    expect(faredOf(volley, 'swap')).toBeUndefined();
  });

  it('a slip counts for whichever defence is kept, an Evade’s for none', () => {
    const slips: Rng = { ...createRng(1), chance: () => true, next: () => 0.5 };
    const dodgeable = { ...blow, dodgeable: true };
    const r = round('guard');
    const slipped = react(r, { attacker: foe(r), target: keeper(r), blow: dodgeable, rng: slips });
    expect(faredOf(slipped, 'guard')).toEqual({ met: 1, stopped: 1 });
    const evading = {
      ...r,
      fighters: r.fighters.map((f) =>
        f.id === 'keeper' ? { ...f, committed: 'evade' as const } : f,
      ),
    };
    const evaded = react(evading, {
      attacker: foe(evading),
      target: keeper(evading),
      blow: dodgeable,
      rng: slips,
    });
    expect(faredOf(evaded, 'guard')).toBeUndefined();
  });

  it('a hit with a hold counts once against a spin; an illusion counts as getting past it', () => {
    const r = round('jutsu:rotation');
    const turn = { actor: foe(r), target: keeper(r), rng: NO_LUCK };
    expect(faredOf(useJutsu(r, turn, GRASP), 'spin')).toEqual({ met: 1, stopped: 1 });
    expect(faredOf(useJutsu(r, turn, HAZE), 'spin')).toEqual({ met: 1, stopped: 0 });
  });

  it('a hold that beats a spin out of chakra counts as getting past it', () => {
    const r = round('jutsu:rotation', { chakra: 0 });
    const hold: CombatTechnique = { ...GRASP, id: 'bind', effects: [{ verb: 'pin', power: 12 }] };
    const turn = { actor: foe(r), target: keeper(r), rng: NO_LUCK };
    expect(faredOf(useJutsu(r, turn, hold), 'spin')).toEqual({ met: 1, stopped: 0 });
  });

  it('a blow a counter met first is the counter’s, never the kept defence’s', () => {
    for (let seed = 1; seed <= 20; seed++) {
      const r = round('guard');
      const waiting = {
        ...r,
        fighters: r.fighters.map((f) =>
          f.id === 'keeper' ? { ...f, committed: 'counter' as const } : f,
        ),
      };
      const met = react(waiting, {
        attacker: foe(waiting),
        target: keeper(waiting),
        blow,
        rng: createRng(seed),
      });
      expect(faredOf(met, 'guard')).toBeUndefined();
    }
  });
});
