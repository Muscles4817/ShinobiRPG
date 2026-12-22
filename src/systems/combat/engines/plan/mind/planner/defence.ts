import { statTier } from '@/systems/stats';

import type { RangeBand } from '../../../../contract';
import { alive } from '../../../../rules/body';
import { RANGE_BANDS } from '../../../../rules/range';
import { cardId } from '../../cards';
import { pairKey } from '../../distance';
import { reactionAt, reactionChoices } from '../../readiness';
import type { DefenceLook, DefencePick } from '../../rethink';
import { opponentsOf } from '../../senses';
import type { CardId, PlanFighter, PlanState } from '../../state';
import { rounded } from '../../whyShape';
import { asKnownTo } from './fair';
import { forwardFrom, silent } from './forward';
import { HORIZON, TIERS } from './ladder';
import { believed } from './search';
import { budgetShares, seedBase } from './think';
import { worthOf } from './value';

/**
 * A thinking fighter's defences between rounds (`docs/design/combat-ai-plan.md`, step 13): at
 * each distance, every defence it could keep is played out in the engine, two exchanges with its
 * own plan going on, over the same seeds, and the one its objective scores best is kept (the one
 * already kept, on a tie). It sees the fight as it could know it (`fair.ts`): foes hold only the
 * cards it has seen them use, so with nothing yet seen of a foe's attacks the defences score alike
 * and it keeps what it has. No table of what meets what: the engine's own rules decide.
 */

/** The fight as it would be with the thinker at this distance from every foe, keeping `card` there. */
function trying(state: PlanState, self: PlanFighter, at: { band: RangeBand; card: CardId }) {
  const fighters = state.fighters.map((f) =>
    f.id === self.id
      ? {
          ...f,
          reactions: {
            ...(f.reactions ?? { close: null, mid: null, far: null }),
            [at.band]: at.card,
          },
        }
      : f,
  );
  return { ...state, fighters };
}

function placed(state: PlanState, self: PlanFighter, band: RangeBand): PlanState {
  const distances: Record<string, RangeBand> = { ...state.distances };
  for (const f of opponentsOf(state.fighters, self)) distances[pairKey(self.id, f.id)] = band;
  return { ...state, distances };
}

/** The defences it could keep at a distance, the one kept first. */
function optionsAt(self: PlanFighter, band: RangeBand): CardId[] {
  const kept = reactionAt(self, band);
  const ids = [...(kept ? [kept] : []), ...reactionChoices(self, band)].map(cardId);
  return [...new Set(ids)];
}

interface Looking {
  readonly selfId: string;
  readonly budget: number;
  readonly seedBase: number;
}

/** Every distance's defence, played out. */
function looked(state: PlanState, { selfId, budget, seedBase: seeds }: Looking): DefencePick[] {
  const real = state.fighters.find((f) => f.id === selfId);
  if (!real) return [];
  const tier = TIERS[statTier(real.attributes.intellect).grade];
  const view = silent(believed(asKnownTo(state, selfId), selfId, tier.blur));
  const self = view.fighters.find((f) => f.id === selfId) ?? real;
  const options = RANGE_BANDS.map((band) => ({ band, cards: optionsAt(self, band) }));
  const tries = options.reduce((sum, o) => sum + o.cards.length, 0);
  const rollouts = Math.max(
    1,
    Math.min(tier.rollouts, Math.floor(budget / Math.max(1, tries * HORIZON))),
  );
  const mind = { selfId, objective: real.objective?.id };
  return options.map(({ band, cards }): DefencePick => {
    const start = placed(view, self, band);
    const worth = (card: CardId) => {
      const forward = forwardFrom(trying(start, self, { band, card }), selfId, seeds);
      const values = Array.from({ length: rollouts }, (_, seed) =>
        worthOf(start, forward.leaf({ sequence: [] }, HORIZON, seed), mind),
      );
      return values.reduce((s, v) => s + v, 0) / rollouts;
    };
    const scores = cards.map((card) => ({ card, v: worth(card) }));
    // The one kept is first, and only a better one replaces it.
    const best = scores.reduce<(typeof scores)[number] | undefined>(
      (top, s) => (top === undefined || s.v > top.v ? s : top),
      undefined,
    );
    return { band, id: best?.card ?? null, scores: scores.map((s) => ({ ...s, v: rounded(s.v) })) };
  });
}

/** The engine's hook: how the thinkers of this fight look at their defences between rounds. */
export function defenceLook(state: PlanState): DefenceLook {
  const shareOf = budgetShares(state, state.fighters.filter(alive));
  return (self, fighters) =>
    looked(
      { ...state, fighters: [...fighters] },
      {
        selfId: self.id,
        budget: shareOf(self),
        seedBase: seedBase(state, self.id),
      },
    );
}
