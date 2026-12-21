import type { CombatantView, CombatView } from '@/systems/combat';

import { fightField } from './fightField';

const fighter = (id: string, side: CombatantView['side']): CombatantView => ({
  id,
  name: id,
  side,
  health: 50,
  maxHealth: 50,
  chakra: 10,
  maxChakra: 10,
  statuses: [],
});

/** You and Rin locked with the chief; Haru apart at far; the archer at mid. */
const view: CombatView = {
  round: 2,
  combatants: [
    fighter('you', 'player'),
    fighter('rin', 'player'),
    fighter('haru', 'player'),
    fighter('chief', 'enemy'),
    fighter('archer', 'enemy'),
  ],
  story: [],
  options: [],
  range: 'close',
  spacing: {
    pairs: [
      { a: 'you', b: 'chief', band: 'close' },
      { a: 'rin', b: 'chief', band: 'close' },
      { a: 'haru', b: 'chief', band: 'far' },
      { a: 'you', b: 'archer', band: 'mid' },
      { a: 'rin', b: 'archer', band: 'far' },
      { a: 'haru', b: 'archer', band: 'far' },
    ],
    groups: [['you', 'rin', 'chief'], ['haru'], ['archer']],
  },
};

const tag = (field: ReturnType<typeof fightField>, id: string) =>
  field.tags.find((t) => t.id === id)!;

describe('the fight scene’s field', () => {
  it('draws a group as one locked cluster in a ring, your side left of theirs', () => {
    const field = fightField(view);
    expect(field.rings.map((r) => [...r.ids].sort())).toEqual([['chief', 'rin', 'you']]);
    expect(tag(field, 'you').locked).toBe(true);
    expect(tag(field, 'haru').locked).toBe(false);
    expect(tag(field, 'you').x).toBeLessThan(tag(field, 'chief').x);
  });

  it('stands those apart on their own side, nearer the middle the closer they are', () => {
    const field = fightField(view);
    expect(tag(field, 'haru').x).toBeLessThan(tag(field, 'you').x);
    expect(tag(field, 'archer').x).toBeGreaterThan(tag(field, 'chief').x);
  });

  it('stamps the foes with their distance from you, or from the teammate picked', () => {
    expect(tag(fightField(view), 'archer').distance).toBe('mid');
    const fromRin = fightField(view, 'rin');
    expect(fromRin.fromName).toBe('rin');
    expect(tag(fromRin, 'archer').distance).toBe('far');
    expect(tag(fromRin, 'you').distance).toBeUndefined();
  });

  it('reads an engine without pairs by each foe’s distance from you', () => {
    const { spacing: _none, ...plain } = view;
    const combatants = plain.combatants.map((c) =>
      c.side === 'enemy' ? { ...c, distance: 'far' as const } : c,
    );
    const field = fightField({ ...plain, combatants });
    expect(field.rings).toEqual([]);
    expect(tag(field, 'chief').distance).toBe('far');
  });

  it('draws the lines that matter between the tags they join', () => {
    const spacing = {
      ...view.spacing!,
      lines: [{ kind: 'open-shot' as const, from: 'archer', to: 'haru' }],
    };
    const field = fightField({ ...view, spacing });
    const [shot] = field.marks;
    expect(shot).toMatchObject({ kind: 'open-shot', side: 'enemy' });
    expect([shot?.x1, shot?.x2]).toEqual([tag(field, 'archer').x, tag(field, 'haru').x]);
  });

  it('measures from you again once the teammate picked has fallen', () => {
    const fallen = {
      ...view,
      combatants: view.combatants.map((c) => (c.id === 'haru' ? { ...c, health: 0 } : c)),
    };
    const field = fightField(fallen, 'haru');
    expect(field.fromYou).toBe(true);
    expect(tag(field, 'archer').distance).toBe('mid');
  });

  it('keeps each ring within its own band, however many groups there are', () => {
    const groups = [
      ['you', 'chief'],
      ['rin', 'archer'],
      ['haru', 'x'],
    ];
    const crowded = {
      ...view,
      combatants: [...view.combatants, fighter('x', 'enemy')],
      spacing: { pairs: [], groups },
    };
    const rings = fightField(crowded).rings;
    rings.slice(1).forEach((r, i) => {
      const above = rings[i]!;
      expect(r.cy - r.ry).toBeGreaterThanOrEqual(above.cy + above.ry);
    });
  });
});
