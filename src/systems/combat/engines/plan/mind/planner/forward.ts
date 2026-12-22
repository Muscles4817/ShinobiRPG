import { createRng } from '@/core';

import type { RangeBand } from '../../../../contract';
import { findCard, fitsBand } from '../../cards';
import { byIntent, rollIntents } from '../../intent';
import { resolveExchange } from '../../round';
import { endOfRound } from '../../roundEnd';
import {
  plainSlots,
  type CardId,
  type Loadout,
  type PlanFighter,
  type PlanState,
} from '../../state';

/**
 * The planner's forward model (`docs/design/combat-ai-plan.md` Part 7): the real Plan & Watch
 * exchange, played on a copy of the fight as the mind believes it, with seeds of its own (never
 * the fight's Rng), silently (no story is kept, and no decision log), so a score is what the
 * engine would really do. A fighter is steered one card at a time: a foe by the card it
 * announces, one of the player's side by a plan of that one card; left unsteered, each plays as
 * it would (the default plan playing on past the searched cards). Simulated states after each
 * prefix are kept per seed, so candidates sharing a first card play it once.
 */

const SEED_STRIDE = 7919;

function forcedLoadout(fighter: PlanFighter, id: CardId): Loadout {
  const card = findCard(fighter, id);
  const slots = (band: RangeBand) =>
    card && fitsBand(card, band, fighter) ? plainSlots([id]) : [];
  return { close: slots('close'), mid: slots('mid'), far: slots('far') };
}

/** One step the look plays: a card, and whom it goes for when the look chose. */
interface Step {
  readonly card: CardId | null;
  readonly aim?: string | undefined;
}

function steered(state: PlanState, selfId: string, { card, aim }: Step): PlanState {
  if (card === null) return state;
  const self = state.fighters.find((f) => f.id === selfId);
  if (!self) return state;
  if (byIntent(self)) {
    const intents = { ...state.intents, [selfId]: card };
    return aim === undefined
      ? { ...state, intents }
      : { ...state, intents, aims: { ...state.aims, [selfId]: aim } };
  }
  const loadout = forcedLoadout(self, card);
  return {
    ...state,
    fighters: state.fighters.map((f) => (f.id === selfId ? { ...f, loadout } : f)),
  };
}

/** A copy of the fight to simulate on: no story, no log of decisions. */
export function silent(state: PlanState): PlanState {
  const { decisions: _log, storyDropped: _dropped, ...rest } = state;
  return { ...rest, story: [] };
}

/** One real exchange on a silent copy, then the round's end and the foes' next intents. */
function exchange(state: PlanState, seed: number): PlanState {
  const rng = createRng(seed);
  const next = endOfRound(resolveExchange(state, rng));
  // What each meant to do and whom they went for were for this exchange.
  const { aims: _aims, ...after } = next;
  return after.result ? after : { ...after, intents: rollIntents(after, rng) };
}

/** A forward model from one decision, counting what it plays. */
export interface Forward {
  /**
   * The state after a sequence of steered cards then unsteered play, to `horizon`, on one seed;
   * the first card at `aim` when the look chose whom it goes for.
   */
  readonly leaf: (line: Line, horizon: number, seed: number) => PlanState;
  readonly played: () => number;
}

/** What the look steers: its cards in order, and whom the first goes for, if it chose. */
export interface Line {
  readonly sequence: readonly CardId[];
  readonly aim?: string | undefined;
}

export function forwardFrom(start: PlanState, selfId: string, seedBase: number): Forward {
  const kept = new Map<string, PlanState>();
  let played = 0;
  const own = start.fighters.find((f) => f.id === selfId)?.loadout;
  const play = (state: PlanState, step: Step, { seed, at }: { seed: number; at: number }) => {
    if (state.result) return state;
    played += 1;
    const unforced =
      step.card === null && own
        ? {
            ...state,
            fighters: state.fighters.map((f) => (f.id === selfId ? { ...f, loadout: own } : f)),
          }
        : state;
    return exchange(steered(unforced, selfId, step), (seedBase + seed) * SEED_STRIDE + at);
  };
  // The first card's target is part of the key: a line aimed elsewhere plays its own exchanges.
  const prefix = ({ sequence, aim }: Line, seed: number): PlanState => {
    if (sequence.length === 0) return start;
    const at = sequence.length - 1;
    const key = `${seed}|${aim ?? ''}|${sequence.join('|')}`;
    const found = kept.get(key);
    if (found) return found;
    const before = prefix({ sequence: sequence.slice(0, -1), aim }, seed);
    const s = play(
      before,
      { card: sequence[at] ?? null, aim: at === 0 ? aim : undefined },
      { seed, at },
    );
    kept.set(key, s);
    return s;
  };
  const leaf = (line: Line, horizon: number, seed: number) => {
    let s = prefix(line, seed);
    for (let k = line.sequence.length; k < horizon && !s.result; k++) {
      s = play(s, { card: null }, { seed, at: k });
    }
    return s;
  };
  return { leaf, played: () => played };
}
