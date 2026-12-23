import { createRng } from '@/core';

import type { CombatantSetup, CombatTechnique } from '../../../../contract';
import { createPlanEngine } from '../../engine';
import { bestKeeping, betweenRounds, type ReadinessLook } from '../../rethink';
import { endOfRound, ROUND_EXCHANGES } from '../../roundEnd';
import { decode, type PlanFighter, type PlanState } from '../../state';
import { DEFENCES } from './defence';
import { looked, lookingFrom } from './readying';

/**
 * A thinking fighter's defences between rounds, played out in the engine (`defence.ts`), and
 * only theirs: anyone else reckons as before (`rethink.ts`).
 */

const SMASH: CombatTechnique = {
  id: 'smash',
  name: 'Smash',
  discipline: 'taijutsu',
  effects: [{ verb: 'break', power: 30 }],
  chakraCost: 0,
};

function fighter(id: string, techniques: CombatTechnique[] = []): CombatantSetup {
  const v = 25;
  return {
    id,
    name: id,
    attributes: {
      strength: v,
      speed: v,
      stamina: v,
      chakraControl: v,
      intellect: 30,
      perception: v,
      willpower: v,
      taijutsu: v,
      ninjutsu: 10,
      genjutsu: 10,
      kenjutsu: 10,
      fuuinjutsu: 10,
    },
    health: 100,
    maxHealth: 100,
    chakra: 80,
    maxChakra: 80,
    techniques,
    perks: [],
  };
}

/** The hero smashes guards; the foe, who thinks, keeps a Guard everywhere. */
function opening(seenSmash: boolean): PlanState {
  const start = createPlanEngine().start(
    {
      player: fighter('hero', [SMASH]),
      allies: [],
      enemies: [fighter('foe')],
      canFlee: false,
    },
    createRng(1),
  );
  const state = decode(start);
  const guarding = state.fighters.map((f) =>
    f.id === 'foe'
      ? { ...f, thinks: true as const, reactions: { close: 'guard', mid: 'guard', far: 'guard' } }
      : f,
  );
  return {
    ...state,
    range: 'close',
    fighters: guarding,
    seen: seenSmash ? { hero: ['jutsu:smash'] } : {},
  };
}

const foeOf = (s: PlanState) => s.fighters.find((f) => f.id === 'foe')!;
const defencesLooked = (s: PlanState, real: PlanFighter) => looked(lookingFrom(s, real)!, DEFENCES);
const keptAt = (picks: ReturnType<typeof defencesLooked>, band: string) =>
  picks.find((p) => p.band === band)?.id;

describe('a thinking fighter looks at its defences between rounds', () => {
  it('keeps its Guard while it has seen nothing that breaks one', () => {
    const state = opening(false);
    const picks = defencesLooked(state, foeOf(state));
    expect(keptAt(picks, 'close')).toBe('guard');
  });

  it('lets the Guard go up close once it has seen a blow that smashes guards', () => {
    const state = opening(true);
    const picks = defencesLooked(state, foeOf(state));
    const close = picks.find((p) => p.band === 'close')!;
    expect(close.id).not.toBe('guard');
    // Every defence it could keep there was played out and scored.
    expect(close.scores.map((s) => s.card)).toContain('guard');
    expect(close.scores.length).toBeGreaterThan(1);
  });

  it('only fighters who think ahead are handed to the look', () => {
    const state = opening(true);
    const looked: string[] = [];
    const look: ReadinessLook = (self) => {
      looked.push(self.id);
      return {};
    };
    // A second foe who doesn't think: reckons as before, never handed to the look.
    const { thinks: _thinks, ...other }: PlanFighter = { ...foeOf(state), id: 'other' };
    const fighters = [...state.fighters, other];
    betweenRounds(fighters, state.reads ?? {}, { look });
    expect(looked).toEqual(['foe']);
  });

  it("looks from the new round's opening, with nothing yet announced", () => {
    const state = opening(true);
    const ended = {
      ...state,
      reads: state.reads ?? {},
      exchange: ROUND_EXCHANGES,
      intents: { foe: 'guard', hero: 'jutsu:smash' },
    };
    const from: PlanState[] = [];
    endOfRound(ended, (start) => {
      from.push(start);
      return {};
    });
    expect(from).toHaveLength(1);
    expect(from[0]).toMatchObject({ exchange: 0, bout: state.bout + 1, intents: {} });
  });

  it('keeps the best defence when none is kept, though every one plays out badly', () => {
    const scores = [
      { id: 'guard', v: -12 },
      { id: 'dodge', v: -4 },
    ];
    const pick = bestKeeping('mid', scores, { kept: null, margin: 3, bare: -Infinity });
    expect(pick.id).toBe('dodge');
  });

  it('holds the defence it keeps against one only a little better', () => {
    const scores = [
      { id: 'guard', v: 3.1 },
      { id: 'dodge', v: 3.2 },
    ];
    expect(bestKeeping('close', scores, { kept: 'guard', margin: 3 }).id).toBe('guard');
    expect(bestKeeping('close', scores, { kept: 'guard', margin: 0 }).id).toBe('dodge');
  });
});
