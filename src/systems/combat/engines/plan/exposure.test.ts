import { createRng, type Rng } from '@/core';

import type { CombatantSetup, CombatTechnique } from '../../contract';
import { REHIDE_EVERY } from '../../rules/conditions';
import { resolveExchange } from './round';
import { dispel, search, startOfTurn } from './senses';
import { initialFighters, plainSlots, type PlanFighter, type PlanState, type Round } from './state';

/** Hiding holds best at first: every glimpse since a hider last hid brings the seekers nearer. */

const attributes = {
  strength: 5,
  speed: 5,
  stamina: 5,
  chakraControl: 5,
  intellect: 5,
  perception: 5,
  willpower: 5,
  taijutsu: 5,
  ninjutsu: 5,
  genjutsu: 5,
  kenjutsu: 5,
  fuuinjutsu: 5,
};

const bolt: CombatTechnique = {
  id: 'bolt',
  name: 'Bolt',
  discipline: 'genjutsu',
  effects: [{ verb: 'damage', power: 10 }],
  chakraCost: 4,
};

function setup(id: string, over: Partial<CombatantSetup> = {}): CombatantSetup {
  return {
    id,
    name: id,
    attributes,
    health: 100,
    maxHealth: 100,
    chakra: 60,
    maxChakra: 60,
    techniques: [],
    ...over,
  };
}

/** A hero against an illusionist (their art their best: they fight from range), who starts hidden. */
function fighters(): PlanFighter[] {
  return initialFighters({
    player: setup('hero'),
    allies: [],
    enemies: [
      setup('foe', {
        attributes: { ...attributes, genjutsu: 10 },
        traits: ['illusionist'],
        techniques: [bolt],
      }),
    ],
    canFlee: true,
  });
}

function roundOf(all: PlanFighter[], number = 1): Round {
  return { number, fighters: all, range: 'mid', story: [], seen: {}, intents: {} };
}

/** Nothing comes up: no search finds, no trace, no dodge. */
const never: Rng = { ...createRng(1), chance: () => false };
const who = (r: { readonly fighters: readonly PlanFighter[] }, id: string) =>
  r.fighters.find((f) => f.id === id)!;

describe('closing in on a hider', () => {
  it('a Search that misses narrows them down for the next look', () => {
    const round = roundOf(fighters());
    const once = search(round, { actor: who(round, 'hero'), target: undefined, rng: never });
    const twice = search(once, { actor: who(once, 'hero'), target: undefined, rng: never });
    expect(who(once, 'foe').exposure).toBe(1);
    expect(who(twice, 'foe').exposure).toBe(2);
  });

  it('so does a Dispel that fails', () => {
    const round = roundOf(fighters());
    const after = dispel(round, { actor: who(round, 'hero'), target: undefined, rng: never });
    expect(who(after, 'foe').exposure).toBe(1);
  });

  it('an attack from hiding leaves a trail', () => {
    const state: PlanState = {
      phase: 'fight',
      round: 1,
      bout: 1,
      exchange: 0,
      fighters: fighters(),
      range: 'mid',
      seen: {},
      intents: {},
      story: [],
      result: null,
      canFlee: true,
    };
    const after = resolveExchange(state, never);
    // Two glimpses: the hero, seeing no one, searched and missed; the foe struck from hiding.
    expect(who(after, 'foe').hidden).toBe(true);
    expect(who(after, 'foe').exposure).toBe(2);
  });

  it('slipping back into hiding starts the search over', () => {
    const found = fighters().map((f) =>
      f.id === 'foe' ? { ...f, hidden: false, exposure: 3 } : f,
    );
    const round = roundOf(found, REHIDE_EVERY);
    const after = startOfTurn(round, who(round, 'foe'), never);
    expect(who(after, 'foe').hidden).toBe(true);
    expect(who(after, 'foe').exposure).toBe(0);
  });
});

describe('a hider felled by their own attack', () => {
  // A hidden striker who walked into a counter and went down with its answer is down, not
  // hiding: the one they struck traces nothing back to them, and nothing more of their turn is
  // told (`turnGoesOn.ts`). Thinking foes found this: a still bird answered a hidden illusionist's
  // blow and was then told tracing the illusion back to them (the bestiary bench's honesty check).
  it('is traced by no one', () => {
    const [hero, foe] = initialFighters({
      player: setup('hero', { attributes: { ...attributes, speed: 40 }, traits: ['illusionist'] }),
      allies: [],
      enemies: [setup('foe', { attributes: { ...attributes, perception: 40, intellect: 40 } })],
      canFlee: true,
    });
    const striker: PlanFighter = {
      ...hero!,
      hidden: true,
      health: 1,
      loadout: { close: plainSlots(['strike']), mid: [], far: [] },
    };
    const waiting: PlanFighter = { ...foe!, committed: 'counter' };
    const state: PlanState = {
      phase: 'fight',
      round: 1,
      bout: 1,
      exchange: 0,
      fighters: [striker, waiting],
      range: 'close',
      seen: {},
      intents: {},
      story: [],
      result: null,
      canFlee: true,
    };
    // Every read comes clean and every trace finds its mark.
    const sure: Rng = { ...createRng(1), next: () => 0, chance: () => true };
    const after = resolveExchange(state, sure);
    expect(who(after, 'hero').health).toBeLessThanOrEqual(0);
    const fell = after.story.findIndex((e) => e.kind === 'fall' && e.who === 'hero');
    expect(fell).toBeGreaterThanOrEqual(0);
    const traced = after.story.filter(
      (e) => e.kind === 'told' && (e.voices ?? []).some((v) => v.startsWith('traced')),
    );
    expect(traced).toEqual([]);
  });
});
