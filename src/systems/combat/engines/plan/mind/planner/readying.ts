import type { RangeBand } from '../../../../contract';
import { alive } from '../../../../rules/body';
import { RANGE_BANDS } from '../../../../rules/range';
import { withMoves } from '../../groups';
import { READY } from '../../readyKinds';
import { bestKeeping, type ReadyPick, type Scored, withReadied } from '../../rethink';
import { opponentsOf } from '../../senses';
import type { CardId, PlanFighter, PlanState } from '../../state';
import type { ReadyKind } from '../../whys';
import { forwardFrom } from './forward';
import { HORIZON } from './ladder';
import { meanOver, mindView, type MindView } from './mindView';
import { budgetShares, seedBase } from './think';
import { worthOf } from './value';

/**
 * A thinking fighter's look, between rounds, at what it keeps ready at each distance
 * (`docs/design/combat-ai-plan.md`, step 13): every choice it could keep there is played out in
 * the engine from the new round's start, two exchanges with its own plan going on, over the same
 * seeds, and the one its objective scores best is kept (the one already kept, unless another
 * beats it by `CHANGE_MARGIN`). It sees the fight as it could know it (`mindView.ts`): foes hold
 * only the cards it has seen them use, so with nothing yet seen that tells the choices apart they
 * score alike and it keeps what it has. No table of what meets what: the engine's own rules
 * decide. What is looked at (defences, hold-offs) is declared as a `Readiness`.
 */

/**
 * How much better, in health, another choice must play out before it replaces the one kept:
 * about a light blow. A few seeds' scores wobble, and a change gives foes a new read.
 */
const CHANGE_MARGIN = 3;

/** One kind of thing a fighter keeps ready at each distance, as the look tries it. */
export interface Readiness {
  /** Which kind: how it is read and kept (`readyKinds.ts`). */
  readonly kind: ReadyKind;
  /** The share of a round's budget this look may spend (`ladder.ts`). */
  readonly share: number;
  /** Everything it could keep at this distance; `null` is keeping nothing. */
  readonly options: (self: PlanFighter, band: RangeBand) => readonly (CardId | null)[];
  /** With what is kept not among the options, what a choice must score above (`bestKeeping`). */
  readonly bare: number;
}

/** The fight as the thinker sees it as the round opens, built once for every look. */
export interface Looking {
  readonly opening: PlanState;
  readonly real: PlanFighter;
  readonly seen: MindView;
}

export function lookingFrom(opening: PlanState, real: PlanFighter): Looking | undefined {
  const seen = mindView(opening, real.id);
  return seen && { opening, real, seen };
}

/** The same look with the thinker keeping what one look just chose. */
export function keptIn(looking: Looking, kind: ReadyKind, picks: readonly ReadyPick[]): Looking {
  const { seen } = looking;
  const keep = (f: PlanFighter) => withReadied(f, { [kind]: picks });
  const view = withSelf(seen.view, seen.self.id, keep);
  return { ...looking, seen: { ...seen, view, self: keep(seen.self) } };
}

/** The fight with the thinker moved to this distance from every foe, as a step there would. */
function placed(state: PlanState, self: PlanFighter, band: RangeBand): PlanState {
  const moves = opponentsOf(state.fighters, self).map((f) => ({
    mover: self.id,
    from: f.id,
    to: band,
  }));
  return { ...state, distances: withMoves(state, moves) };
}

/** The fight with the thinker as `keep` makes them. */
export function withSelf(
  state: PlanState,
  selfId: string,
  keep: (f: PlanFighter) => PlanFighter,
): PlanState {
  return { ...state, fighters: state.fighters.map((f) => (f.id === selfId ? keep(f) : f)) };
}

/** Every distance's choice, played out within the exchanges this look may spend. */
export function looked({ opening, real, seen }: Looking, what: Readiness): ReadyPick[] {
  const { tier, view, self, mind } = seen;
  const { kept: keptAt, keep } = READY[what.kind];
  const budget = budgetShares(opening, opening.fighters.filter(alive), what.share)(real);
  const options = RANGE_BANDS.map((band) => ({ band, ids: what.options(self, band) }));
  // A distance with nothing to choose between needs no look.
  const tries = options.reduce((sum, o) => sum + (o.ids.length > 1 ? o.ids.length : 0), 0);
  const rollouts = Math.max(
    1,
    Math.min(tier.rollouts, Math.floor(budget / Math.max(1, tries * HORIZON))),
  );
  const seeds = seedBase(opening, real.id);
  return options.map(({ band, ids }): ReadyPick => {
    // What is kept counts only while it is still a choice: an emptied pouch is kept no longer.
    const held = keptAt(self, band);
    const kept = ids.includes(held) ? held : null;
    const [only = kept] = ids;
    if (ids.length <= 1) return { band, id: only, scores: [] };
    const start = placed(view, self, band);
    const scores = ids.map((id): Scored => {
      const keeping = withSelf(start, self.id, (f) => keep(f, band, id));
      const forward = forwardFrom(keeping, self.id, seeds);
      const v = meanOver(rollouts, (seed) =>
        worthOf(start, forward.leaf({ sequence: [] }, HORIZON, seed), mind),
      );
      return { id, v };
    });
    return bestKeeping(band, scores, { kept, margin: CHANGE_MARGIN, bare: what.bare });
  });
}
