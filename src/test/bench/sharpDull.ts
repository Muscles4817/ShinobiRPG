import { createRng } from '@/core';
import { createPlanEngine, type CombatState } from '@/systems/combat';
import { decode } from '@/systems/combat/engines/plan/state';

import { GRADE_MIDPOINT, toSetup, type FighterSpec } from './fighters';
import { castMember, type CastId } from './matrixCast';
import { STALEMATE_EXCHANGES } from './runner';

/**
 * Sharp beats dull (`docs/design/combat-ai-plan.md` Part 12): one build fought against itself,
 * the same stats but for intellect, which is where tactical intelligence comes from
 * (`mind/competence.ts`) and what sets a thinking mind's tier (`mind/planner/ladder.ts`). The
 * sharp copy's intellect sits squarely in A, the dull copy's in E. Intellect also feeds a few
 * rules (reading an attack, searching, traps), so the same pairing fought by instinct is the
 * control: what thinking adds is the gap between the two.
 */

export type Wits = 'sharp' | 'dull';

const INTELLECT: Readonly<Record<Wits, number>> = {
  sharp: GRADE_MIDPOINT.A,
  dull: GRADE_MIDPOINT.E,
};

/** A cast member at chūnin with their intellect set to the sharp or dull grade. */
export function witted(id: CastId, wits: Wits): FighterSpec {
  const spec = castMember(id, 'chunin');
  return { ...spec, stats: { ...spec.stats, intellect: INTELLECT[wits] } };
}

export interface SharpDullBout {
  /** Who won, or neither within the stalemate limit. */
  readonly winner: Wits | 'neither';
  /** The sharp copy's health share left, less the dull copy's. */
  readonly margin: number;
  readonly exchanges: number;
}

export interface SharpDullSetup {
  readonly seed: number;
  /** Which copy fights as the player (watched); the other is the foe. */
  readonly sharpSide: 'player' | 'foe';
  /** Both minds think ahead; otherwise both play by instinct. */
  readonly thinking: boolean;
}

/** One watched bout of a build against itself, sharp against dull. */
export function sharpDullBout(id: CastId, setup: SharpDullSetup): SharpDullBout {
  const { seed, sharpSide, thinking } = setup;
  const playerWits: Wits = sharpSide === 'player' ? 'sharp' : 'dull';
  const foeWits: Wits = sharpSide === 'player' ? 'dull' : 'sharp';
  const engine = createPlanEngine();
  const rng = createRng(seed);
  let state: CombatState = engine.start(
    {
      player: toSetup(witted(id, playerWits), 'player'),
      allies: [],
      enemies: [toSetup(witted(id, foeWits), 'foe')],
      canFlee: false,
      watch: true,
      ...(thinking ? {} : { instinct: true }),
    },
    rng,
  );
  let n = 0;
  for (; n < STALEMATE_EXCHANGES && !engine.outcome(state); n++) {
    const next = engine.act(state, { optionId: 'next' }, rng);
    if (!next.ok) throw new Error(next.error);
    state = next.value;
  }
  const end = decode(state);
  const share = (fighterId: string) => {
    const f = end.fighters.find((x) => x.id === fighterId);
    return f ? Math.max(0, f.health) / f.maxHealth : 0;
  };
  const result = engine.outcome(state)?.result;
  const playerWon = result === 'victory';
  const foeWon = result === 'defeat';
  const sharpId = sharpSide === 'player' ? 'player' : 'foe';
  const dullId = sharpSide === 'player' ? 'foe' : 'player';
  const sharpWon = sharpSide === 'player' ? playerWon : foeWon;
  const dullWon = sharpSide === 'player' ? foeWon : playerWon;
  return {
    winner: sharpWon ? 'sharp' : dullWon ? 'dull' : 'neither',
    margin: share(sharpId) - share(dullId),
    exchanges: n,
  };
}

/** Sharp against dull over a build's seeds, each seed fought from both sides. */
export interface Tally {
  readonly sharp: number;
  readonly dull: number;
  readonly neither: number;
  /** Summed sharp-minus-dull health share. */
  readonly margin: number;
}

export const EMPTY_TALLY: Tally = { sharp: 0, dull: 0, neither: 0, margin: 0 };

export function tallied(t: Tally, b: SharpDullBout): Tally {
  return {
    sharp: t.sharp + (b.winner === 'sharp' ? 1 : 0),
    dull: t.dull + (b.winner === 'dull' ? 1 : 0),
    neither: t.neither + (b.winner === 'neither' ? 1 : 0),
    margin: t.margin + b.margin,
  };
}

export function tallyOf(
  id: CastId,
  { seeds, thinking }: { seeds: number; thinking: boolean },
): Tally {
  let t = EMPTY_TALLY;
  for (let seed = 1; seed <= seeds; seed++) {
    for (const sharpSide of ['player', 'foe'] as const) {
      t = tallied(t, sharpDullBout(id, { seed, sharpSide, thinking }));
    }
  }
  return t;
}
