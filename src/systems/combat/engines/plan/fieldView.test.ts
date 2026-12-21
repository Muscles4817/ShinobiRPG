import type { CombatantSetup, CombatTechnique } from '../../contract';
import { fieldView } from './fieldView';
import type { FieldSpacing } from './distance';
import { initialFighters, plainSlots, type PlanFighter } from './state';

const attributes = {
  strength: 10,
  speed: 10,
  stamina: 20,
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

const bolt: CombatTechnique = {
  id: 'bolt',
  name: 'Bolt',
  discipline: 'ninjutsu',
  effects: [{ verb: 'damage', power: 10 }],
  reach: ['mid', 'far'],
  chakraCost: 5,
};

function setup(id: string, techniques: CombatTechnique[] = []): CombatantSetup {
  const pool = { health: 100, maxHealth: 100, chakra: 60, maxChakra: 60 };
  return { id, name: id, attributes, ...pool, techniques };
}

/** `a` locked with `x`; `b` at mid from `x` and far from `y`; `y` far from everyone. */
function field(change: (f: PlanFighter) => PlanFighter = (f) => f): FieldSpacing {
  const fighters = initialFighters({
    player: setup('a'),
    allies: [setup('b', [bolt])],
    enemies: [setup('x'), setup('y')],
    canFlee: true,
  }).map(change);
  const distances = { 'a|x': 'close', 'a|y': 'far', 'b|x': 'mid', 'b|y': 'far' } as const;
  return { fighters, range: 'close', distances };
}

describe('the field as a screen draws it', () => {
  it('has every pair across the sides at its distance, and the groups', () => {
    const view = fieldView(field());
    expect(view.pairs).toContainEqual({ a: 'b', b: 'x', band: 'mid' });
    expect(view.groups).toEqual([['a', 'x']]);
    expect(view.lines).toBeUndefined();
  });

  it('draws an open shot and a hold-off from someone apart, and someone closing in', () => {
    const view = fieldView(
      field((f) =>
        f.id === 'b'
          ? {
              ...f,
              loadout: { close: [], mid: plainSlots(['jutsu:bolt']), far: [] },
              holdOff: { close: null, mid: 'jutsu:bolt', far: null },
            }
          : f.id === 'y'
            ? { ...f, keepAt: 'mid' }
            : f,
      ),
    );
    expect(view.lines).toEqual([
      { kind: 'open-shot', from: 'b', to: 'x' },
      { kind: 'hold-off', from: 'b', to: 'x' },
      { kind: 'closing', from: 'y', to: 'a' },
    ]);
  });
});
