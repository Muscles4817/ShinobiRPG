import { REACTION_SETTING, type CombatantView, type CombatView } from '@/systems/combat';

import { fieldNote, fightHeading, readyDefences } from './fightHeading';

const fighter = (id: string, side: CombatantView['side'], health = 50): CombatantView => ({
  id,
  name: id === 'you' ? 'Aoi' : id.charAt(0).toUpperCase() + id.slice(1),
  side,
  health,
  maxHealth: 50,
  chakra: 10,
  maxChakra: 10,
  statuses: [],
});

const view: CombatView = {
  round: 2,
  combatants: [
    fighter('you', 'player'),
    fighter('rin', 'player'),
    fighter('archer', 'enemy'),
    fighter('rogue', 'enemy'),
    fighter('thug', 'enemy', 0),
  ],
  story: [],
  options: [],
  range: 'mid',
};

const place = { where: 'Tōrōgakure', slot: 'evening' } as const;

describe('the fight’s heading', () => {
  it('names the round in words, the place and time, and those still standing on each side', () => {
    expect(fightHeading(view, place)).toEqual({
      title: 'Round two',
      phrase: 'Tōrōgakure in the evening, two against two',
    });
  });

  it('says one on one, and a round called to a stop', () => {
    const duel = { ...view, called: 'Time is called', combatants: view.combatants.slice(1, 3) };
    expect(fightHeading(duel, { ...place, slot: 'night' })).toEqual({
      title: 'Round two, stopped',
      phrase: 'Tōrōgakure at night, one on one',
    });
  });

  it('counts in figures past twelve', () => {
    expect(fightHeading({ ...view, round: 13 }, place).title).toBe('Round 13');
  });
});

describe('what matters on the field', () => {
  it('tells this round’s lines, you in the second person', () => {
    const lines = [
      { kind: 'open-shot', from: 'archer', to: 'rin' },
      { kind: 'hold-off', from: 'you', to: 'rogue' },
      { kind: 'closing', from: 'rogue', to: 'you' },
    ] as const;
    expect(fieldNote({ ...view, spacing: { pairs: [], groups: [], lines } })).toBe(
      'Archer has an open shot at Rin. You have something ready for Rogue. Rogue is closing in on you.',
    );
  });

  it('says nothing when nothing stands out', () => {
    expect(fieldNote(view)).toBeNull();
  });
});

describe('the defences ready', () => {
  const ready = (group: string, label: string, selected: boolean, owner?: string) => ({
    id: `${group}:${label}:${owner ?? ''}`,
    label,
    detail: '',
    kind: 'plan' as const,
    group,
    setting: REACTION_SETTING,
    selected,
    ...(owner ? { owner } : {}),
  });

  it('gives yours at each distance, the one where you stand marked', () => {
    const options = [
      ready('Close', 'Guard', true),
      ready('Mid', 'Guard', false),
      ready('Mid', 'Dodge', true),
      ready('Far', 'Dodge', true, 'rin'),
    ];
    expect(readyDefences({ ...view, options })).toEqual([
      { band: 'close', where: 'Up close', defence: 'Guard', held: true, here: false },
      { band: 'mid', where: 'At mid range', defence: 'Dodge', held: true, here: true },
      { band: 'far', where: 'Far off', defence: 'Nothing', held: false, here: false },
    ]);
  });

  it('shows nothing for an engine that keeps no defences ready', () => {
    expect(readyDefences(view)).toEqual([]);
  });
});
