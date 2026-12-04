import { textOf, linesOf } from '@/test/fightLines';
import type { CombatantSetup, CombatTechnique } from '../../contract';
import { initialFighters, type PlanFighter, type Round } from './state';
import { watchedBy } from './mimicry';

/** Mimicry: a technique watched is a technique copied, and put to use. */

const attributes = {
  strength: 10,
  speed: 10,
  stamina: 10,
  chakraControl: 10,
  intellect: 30,
  perception: 30,
  willpower: 10,
  taijutsu: 10,
  ninjutsu: 30,
  genjutsu: 10,
  kenjutsu: 10,
  fuuinjutsu: 10,
};

const bullet: CombatTechnique = {
  id: 'bullet',
  name: 'Bullet',
  discipline: 'ninjutsu',
  effects: [{ verb: 'damage', power: 16 }],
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

function round(perks: CombatantSetup['perks'] = ['insight', 'mimicry']): Round {
  const fighters = initialFighters({
    player: setup('copier', { perks }),
    allies: [],
    enemies: [setup('user', { techniques: [bullet] })],
    canFlee: true,
  }).map((f): PlanFighter =>
    f.id === 'copier'
      ? { ...f, loadout: { close: [{ card: 'strike' }], mid: [{ card: 'throw' }], far: [] } }
      : f,
  );
  return { number: 1, fighters, range: 'mid', story: [], seen: {}, intents: {} };
}

const copier = (r: Round) => r.fighters.find((f) => f.id === 'copier')!;
const user = (r: Round) => r.fighters.find((f) => f.id === 'user')!;

describe('mimicry', () => {
  it('copies a technique watched: into the kit and the plan, told as the copier’s', () => {
    const r = round();
    const after = watchedBy(r, user(r), bullet);
    expect(copier(after).techniques.map((t) => t.id)).toContain('bullet');
    expect(copier(after).copied).toEqual(['bullet']);
    expect(copier(after).loadout.mid.map((s) => s.card)).toEqual(['throw', 'jutsu:bullet']);
    const told = linesOf(after.story).at(-1)!;
    expect(told.text).toMatch(/takes? in every seal of Bullet/);
    expect(told.actor).toBe('copier');
  });

  it('copies no blade art into empty hands: the eyes take the movement, not the blade', () => {
    const draw: CombatTechnique = {
      id: 'draw',
      name: 'Draw',
      discipline: 'kenjutsu',
      needs: { weapon: 'blade' },
      effects: [{ verb: 'damage', power: 14 }],
      chakraCost: 0,
    };
    const bare = round();
    expect(copier(watchedBy(bare, user(bare), draw)).techniques).toEqual([]);
    const held = { name: 'Katana', weaponClass: 'sword', rank: 'D' } as const;
    const armed = {
      ...bare,
      fighters: bare.fighters.map((f) => (f.id === 'copier' ? { ...f, gear: { held } } : f)),
    };
    expect(copier(watchedBy(armed, user(armed), draw)).copied).toEqual(['draw']);
  });

  it('copies nothing without the perk, or while dazed', () => {
    const plain = round(['insight']);
    expect(textOf(watchedBy(plain, user(plain), bullet).story)).toEqual([]);
    const r = round();
    const dazed = {
      ...r,
      fighters: r.fighters.map((f) => (f.id === 'copier' ? { ...f, stunned: 1 } : f)),
    };
    expect(textOf(watchedBy(dazed, user(dazed), bullet).story)).toEqual([]);
  });
});
