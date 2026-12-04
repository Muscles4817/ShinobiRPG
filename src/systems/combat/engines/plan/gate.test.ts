import { createRng } from '@/core';
import { textOf } from '@/test/fightLines';

import type { CombatantSetup, CombatTechnique, RangeBand } from '../../contract';
import type { CombatWeapon, WeaponClass } from '../../gearContract';
import { reachIn } from '../../rules/reach';
import { reachOf } from '../../rules/range';
import { NEEDS_WEAPON } from '../../rules/weapons';
import { fitsBand, meansMissing, playable, strikeCard, type Card } from './cards';
import { pairKey } from './distance';
import { aimFitting, canTarget, turnedBack } from './gate';
import { slotVerdict } from './slots';
import { initialFighters, type PlanFighter, type Round } from './state';

/**
 * The gate (`gate.ts`): one answer to "can this fighter use this card on this target?", asked by
 * every chooser and again as the card is played. Each case is a bug a fight record showed.
 */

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

/** A draw-cut that names no reach of its own and needs a blade: Iaidō Draw. */
const draw: CombatTechnique = {
  id: 'draw',
  name: 'Draw',
  discipline: 'kenjutsu',
  needs: { weapon: 'blade' },
  effects: [{ verb: 'damage', power: 14 }],
  chakraCost: 0,
};
const drawCard: Card = { kind: 'jutsu', technique: draw };

function weapon(weaponClass: WeaponClass): CombatWeapon {
  return { name: weaponClass, weaponClass, rank: 'D' };
}

function setup(id: string, overrides: Partial<CombatantSetup> = {}): CombatantSetup {
  const base = { id, name: id, attributes, health: 100, maxHealth: 100, chakra: 60 };
  return { ...base, maxChakra: 60, techniques: [], ...overrides };
}

/** The hero and a clone of theirs against Lee, all at `range` unless a pair says otherwise. */
function field(range: RangeBand, pairs: Readonly<Record<string, RangeBand>> = {}): Round {
  const fighters = initialFighters({
    player: setup('hero'),
    allies: [setup('clone', { health: 10 })],
    enemies: [setup('lee', { techniques: [draw], gear: { held: weapon('sword') } })],
    canFlee: true,
  });
  return { number: 1, fighters, range, distances: pairs, story: [], seen: {}, intents: {} };
}

const who = (round: Round, id: string): PlanFighter => round.fighters.find((f) => f.id === id)!;

describe('the gate', () => {
  it('holds a blade art to a blade in hand: no gear is empty hands (Tenten’s Iaidō Draw)', () => {
    const fighters = initialFighters({
      player: setup('tenten', { techniques: [draw] }),
      allies: [],
      enemies: [setup('foe')],
      canFlee: true,
    });
    const tenten = fighters[0]!;
    expect(tenten.gear).toEqual({});
    expect(meansMissing(tenten, drawCard)).toBe(NEEDS_WEAPON.blade);
    expect(playable(tenten, drawCard)).toBe(false);
    expect(meansMissing(tenten, { kind: 'counter', waits: 'blade' })).toBe(NEEDS_WEAPON.blade);
    const round: Round = { number: 1, fighters, range: 'close', story: [], seen: {}, intents: {} };
    expect(slotVerdict(tenten, round, { card: 'jutsu:draw' })).toEqual({ passed: 'cannot-use' });
    const armed = { ...tenten, gear: { held: weapon('sword') } };
    expect(playable(armed, drawCard)).toBe(true);
  });

  it('reads a blade art’s reach from the weapon held, as its plain cut’s (Iaidō Draw at mid)', () => {
    const [sword] = initialFighters({
      player: setup('sword', { gear: { held: weapon('sword') } }),
      allies: [],
      enemies: [],
      canFlee: true,
    });
    const spear = { ...sword!, gear: { held: weapon('polearm') } };
    expect(reachIn(sword!, draw)).toEqual(['close']);
    expect(reachIn(spear, draw)).toEqual(['close', 'mid']);
    expect(reachOf(draw)).toEqual(['close']);
    for (const f of [sword!, spear]) {
      for (const band of ['close', 'mid', 'far'] as const) {
        expect(fitsBand(drawCard, band, f)).toBe(fitsBand(strikeCard(f), band, f));
      }
    }
  });

  it('keeps a blade guard ready at every distance: only an attack reaches as the weapon does', () => {
    const guard: CombatTechnique = {
      ...draw,
      id: 'guard',
      effects: [{ verb: 'substitute', power: 6 }],
    };
    const sword = { gear: { held: weapon('sword') } };
    expect(reachIn(sword, guard)).toEqual(reachOf(guard));
    expect(reachIn(sword, guard)).toEqual(['close', 'mid', 'far']);
  });

  it('aims a blow only at a foe it reaches across their own distance (Lee and the clone)', () => {
    const round = field('close', { [pairKey('clone', 'lee')]: 'mid' });
    const lee = who(round, 'lee');
    const verdict = slotVerdict(lee, round, { card: 'strike', target: 'weakest' });
    expect(verdict).toMatchObject({ plays: { target: { id: 'hero' } } });
    expect(canTarget(round, lee, { kind: 'strike' }, who(round, 'clone'))).toBe('out-of-reach');
    const aim = { actor: lee, card: { kind: 'strike' } as const, rng: createRng(1) };
    const open = [who(round, 'hero'), who(round, 'clone')];
    expect(aimFitting(round, { ...aim, aim: who(round, 'clone'), open })?.id).toBe('hero');
  });

  it('passes a card over when no foe stands where it reaches, whoever is nearest', () => {
    const round = field('mid', { [pairKey('hero', 'lee')]: 'close' });
    const lee = who(round, 'lee');
    const reaching = slotVerdict(lee, round, { card: 'jutsu:draw', target: 'weakest' });
    expect(reaching).toMatchObject({ plays: { target: { id: 'hero' } } });
    const apart = field('mid');
    expect(slotVerdict(who(apart, 'lee'), apart, { card: 'jutsu:draw' })).toEqual({
      passed: 'out-of-reach',
    });
  });

  it('turns back at resolution an attack sent out of reach, told, and keeps the breach', () => {
    const round = field('mid');
    const turn = { actor: who(round, 'lee'), target: who(round, 'hero') };
    const back = turnedBack(round, turn, { kind: 'strike' });
    expect(back?.breach).toEqual({
      actor: 'lee',
      card: 'strike',
      target: 'hero',
      barred: 'out-of-reach',
    });
    expect(textOf(back!.story)).toEqual(['Hero is out of lee’s reach.']);
    const close = field('close');
    const near = { actor: who(close, 'lee'), target: who(close, 'hero') };
    expect(turnedBack(close, near, { kind: 'strike' })).toBeNull();
  });
});
