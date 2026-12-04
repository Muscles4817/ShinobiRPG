import { createRng } from '@/core';

import type { CombatantSetup, CombatTechnique } from '../../contract';
import { useJutsu } from './jutsu';
import { adaptsAfter } from './judgement';
import { readOf } from './reads';
import { betweenRounds } from './rethink';
import { initialFighters, type PlanFighter, type Reads, type Round } from './state';

/** Rethinking the defence kept between rounds, from what was thrown and how it fared (`rethink.ts`). */

const attributes = {
  strength: 15,
  speed: 15,
  stamina: 20,
  chakraControl: 20,
  // A D-grade mind, as Neji's: rethinks after four attacks.
  intellect: 8,
  perception: 15,
  willpower: 15,
  taijutsu: 25,
  ninjutsu: 20,
  genjutsu: 10,
  kenjutsu: 5,
  fuuinjutsu: 5,
};

const ROTATION: CombatTechnique = {
  id: 'rotation',
  name: 'Rotation',
  discipline: 'taijutsu',
  effects: [{ verb: 'substitute', power: 14, spins: true }],
  chakraCost: 6,
};
const FIREBALL: CombatTechnique = {
  id: 'fireball',
  name: 'Fireball',
  discipline: 'ninjutsu',
  rank: 'C',
  reach: ['close', 'mid', 'far'],
  effects: [{ verb: 'damage', power: 18 }],
  chakraCost: 8,
};

const SPIN = 'jutsu:rotation';
const ATTACKS = adaptsAfter({ attributes });

function setup(id: string, extra: Partial<CombatantSetup> = {}): CombatantSetup {
  return {
    id,
    name: id,
    attributes,
    health: 100,
    maxHealth: 100,
    chakra: 100,
    maxChakra: 100,
    techniques: [],
    ...extra,
  };
}

/** A spinner (the foe) keeping these defences, against a hero who throws techniques. */
function fight(reactions: PlanFighter['reactions'], chakra = 100): PlanFighter[] {
  return initialFighters({
    player: setup('hero', { techniques: [FIREBALL] }),
    allies: [],
    enemies: [setup('spinner', { techniques: [ROTATION], chakra })],
    canFlee: false,
  }).map((f) => (f.id === 'spinner' && reactions ? { ...f, reactions } : f));
}

const keptBy = (fighters: readonly PlanFighter[]) =>
  fighters.find((f) => f.id === 'spinner')?.reactions?.close;

describe('rethinking a defence between rounds', () => {
  it('a spinner whose spin turned everything aside keeps it', () => {
    const fighters = fight({ close: SPIN, mid: SPIN, far: SPIN });
    // Three techniques thrown up close, every one turned aside, and one more seen elsewhere.
    let round: Round = {
      number: 1,
      fighters,
      range: 'close',
      story: [],
      seen: {},
      intents: {},
    };
    const hero = fighters.find((f) => f.id === 'hero')!;
    for (let n = 0; n < ATTACKS - 1; n++) {
      const spinner = round.fighters.find((f) => f.id === 'spinner')!;
      const turn = { actor: hero, target: spinner, rng: createRng(n + 1) };
      round = useJutsu(round, turn, FIREBALL);
    }
    const fared = readOf(round.reads, 'spinner').fared?.close?.spin;
    // Every technique that reached the spin was turned aside whole.
    expect(fared?.met).toBeGreaterThan(0);
    expect(fared?.stopped).toBe(fared?.met);
    const reads: Reads = {
      ...round.reads,
      hero: { defences: {}, attacks: { jutsu: ATTACKS } },
    };
    const after = betweenRounds(round.fighters, reads);
    expect(keptBy(after.fighters)).toBe(SPIN);
    expect(after.changes).toEqual([]);
  });

  it('lets a spin go when chakra no longer pays for it', () => {
    const reads: Reads = { hero: { defences: {}, attacks: { jutsu: ATTACKS } } };
    const dry = fight({ close: SPIN, mid: SPIN, far: SPIN }, 4);
    expect(keptBy(betweenRounds(dry, reads).fighters)).not.toBe(SPIN);
  });

  it('lets a Guard go that keeps letting blows through, though the table favours it', () => {
    const guarding = fight({ close: 'guard', mid: 'guard', far: 'guard' }).map((f) =>
      f.id === 'spinner' ? { ...f, techniques: [] } : f,
    );
    const table: Reads = { hero: { defences: {}, attacks: { blow: ATTACKS * 2 } } };
    expect(keptBy(betweenRounds(guarding, table).fighters)).toBe('guard');
    const beaten: Reads = {
      ...table,
      spinner: {
        defences: { close: 'guard' },
        attacks: {},
        fared: { close: { guard: { met: ATTACKS * 2, stopped: 0 } } },
      },
    };
    const after = betweenRounds(guarding, beaten);
    expect(keptBy(after.fighters)).toBe('dodge');
    // Said with every candidate's score, for the decision log.
    expect(after.changes[0]).toMatchObject({
      fighterId: 'spinner',
      to: 'dodge',
      reason: { k: 'defence', band: 'close', from: 'guard' },
    });
    const scores = after.changes[0]?.reason.scores ?? [];
    const score = (card: string) => scores.find((s) => s.card === card)?.v ?? 0;
    expect(score('dodge')).toBeGreaterThan(score('guard'));
  });

  it('keeps a Guard doing what a Guard does, rather than chase an untried Dodge', () => {
    const guarding = fight({ close: 'guard', mid: 'guard', far: 'guard' }).map((f) =>
      f.id === 'spinner' ? { ...f, techniques: [] } : f,
    );
    // Keeping out three fifths of every blow: what a Guard keeps out, short of the table's word.
    const record = { met: ATTACKS * 2, stopped: ATTACKS * 1.2 };
    const reads: Reads = {
      hero: { defences: {}, attacks: { blow: ATTACKS * 2 } },
      spinner: { defences: { close: 'guard' }, attacks: {}, fared: { close: { guard: record } } },
    };
    const after = betweenRounds(guarding, reads);
    expect(keptBy(after.fighters)).toBe('guard');
    expect(after.changes).toEqual([]);
  });
});
