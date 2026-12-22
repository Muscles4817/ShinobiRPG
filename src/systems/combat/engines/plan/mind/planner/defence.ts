import type { RangeBand } from '../../../../contract';
import { alive } from '../../../../rules/body';
import { RANGE_BANDS } from '../../../../rules/range';
import { cardId } from '../../cards';
import { withMoves } from '../../groups';
import { defenceOptions, reactionAt, withReaction } from '../../readiness';
import { bestKeeping, type DefencePick } from '../../rethink';
import { opponentsOf } from '../../senses';
import type { CardId, PlanFighter, PlanState } from '../../state';
import { forwardFrom } from './forward';
import { DEFENCE_LOOK_SHARE, HORIZON } from './ladder';
import { meanOver, mindView } from './mindView';
import { budgetShares, seedBase } from './think';
import { worthOf } from './value';

/**
 * A thinking fighter's defences between rounds (`docs/design/combat-ai-plan.md`, step 13): at
 * each distance, every defence it could keep is played out in the engine from the new round's
 * start, two exchanges with its own plan going on, over the same seeds, and the one its
 * objective scores best is kept (the one already kept, on a tie). It sees the fight as it could
 * know it (`mindView.ts`): foes hold only the cards it has seen them use, so with nothing yet seen
 * that tells the defences apart they score alike and it keeps what it has. No table of what meets
 * what: the engine's own rules decide.
 */

/**
 * How much better, in health, another defence must play out before it replaces the one kept:
 * about a light blow. A few seeds' scores wobble, and a change gives foes a new read.
 */
const CHANGE_MARGIN = 3;

/** The fight with the thinker moved to this distance from every foe, as a step there would. */
function placed(state: PlanState, self: PlanFighter, band: RangeBand): PlanState {
  const moves = opponentsOf(state.fighters, self).map((f) => ({
    mover: self.id,
    from: f.id,
    to: band,
  }));
  return { ...state, distances: withMoves(state, moves) };
}

/** The fight with the thinker keeping `card` at this distance. */
function keeping(state: PlanState, selfId: string, at: { band: RangeBand; card: CardId }) {
  const fighters = state.fighters.map((f) =>
    f.id === selfId ? withReaction(f, at.band, at.card) : f,
  );
  return { ...state, fighters };
}

/** Every distance's defence, played out within the exchanges it may spend. */
export function defencesLooked(opening: PlanState, real: PlanFighter): DefencePick[] {
  const seen = mindView(opening, real.id);
  if (!seen) return [];
  const { tier, view, self, mind } = seen;
  const budget = budgetShares(opening, opening.fighters.filter(alive), DEFENCE_LOOK_SHARE)(real);
  const options = RANGE_BANDS.map((band) => ({
    band,
    cards: defenceOptions(self, band).map(cardId),
  }));
  // A distance with nothing to choose between needs no look.
  const tries = options.reduce((sum, o) => sum + (o.cards.length > 1 ? o.cards.length : 0), 0);
  const rollouts = Math.max(
    1,
    Math.min(tier.rollouts, Math.floor(budget / Math.max(1, tries * HORIZON))),
  );
  const seeds = seedBase(opening, real.id);
  return options.map(({ band, cards }): DefencePick => {
    const kept = reactionAt(self, band);
    const keptId = kept ? cardId(kept) : null;
    if (cards.length <= 1) return { band, id: cards[0] ?? keptId, scores: [] };
    const start = placed(view, self, band);
    const scores = cards.map((card) => {
      const forward = forwardFrom(keeping(start, self.id, { band, card }), self.id, seeds);
      const v = meanOver(rollouts, (seed) =>
        worthOf(start, forward.leaf({ sequence: [] }, HORIZON, seed), mind),
      );
      return { card, v };
    });
    // With none kept, the best is kept, whatever it scores: any defence is a choice made.
    return bestKeeping(band, scores, { kept: keptId, margin: CHANGE_MARGIN, bare: -Infinity });
  });
}
