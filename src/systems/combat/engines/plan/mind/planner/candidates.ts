import type { Discipline } from '@/systems/techniques';

import { RANGE_BANDS } from '../../../../rules/range';
import { cardId, findCard, isReaction, kitCards, type Card } from '../../cards';
import { asRound } from '../../intent';
import { plannedPlay } from '../../priority';
import { fromSlot } from '../../slots';
import type { CardId, PlanFighter, PlanState } from '../../state';
import { competenceOf, tierFor } from '../competence';
import { enabledBy, holdsNow, makes, type Fact } from './facts';
import type { Line } from './forward';
import { TIERS, type Tier } from './ladder';
import { otherTargets } from './targets';

/**
 * What the planner scores (`search.ts`): single first cards in the order the search's glance puts them (`rank`: every card it could
 * play, one exchange ahead in the real engine, so a step, a Gather or an Evade is weighed as an
 * attack is), as many as its tier looks at, and pairs where the first card makes true what the
 * second needs (`facts.ts`), proposed as deep as the mind sees: tactical intelligence, lifted by
 * expertise for a pair inside one art.
 */

/** A line of cards (`forward.ts`), the first at someone the fighter wouldn't go for anyway or not. */
export interface Candidate extends Line {
  /** The facts each step relied on that earlier steps made (none for the first). */
  readonly relies: readonly (readonly Fact[])[];
}

/** Every card the fighter could play somewhere (ready defences aside), by id. */
function actionsOf(fighter: PlanFighter): CardId[] {
  const ids = RANGE_BANDS.flatMap((band) =>
    kitCards(fighter, band)
      .filter((c) => !isReaction(c))
      .map(cardId),
  );
  return [...new Set(ids)];
}

function artOf(card: Card): Discipline | null {
  if (card.kind === 'jutsu') return card.technique.discipline;
  if (card.kind === 'strike') return 'taijutsu';
  return card.kind === 'throw' ? 'kenjutsu' : null;
}

/** How deep a pair this mind proposes: its own tier, or its art's for a pair inside one art. */
function pairsFor(self: PlanFighter, cards: readonly Card[], tier: Tier): boolean {
  if (tier.chain >= 1) return true;
  const arts = cards.map(artOf).filter((a): a is Discipline => a !== null);
  if (arts.length < cards.length) return false;
  return TIERS[tierFor(competenceOf(self), arts)].chain >= 1;
}

function pairs(
  state: PlanState,
  self: PlanFighter,
  tier: Tier,
  sets: { first: CardId[]; all: CardId[] },
) {
  const now = holdsNow(state, self);
  return sets.first.flatMap((a) => {
    const ca = findCard(self, a);
    const made = ca ? [...makes(ca, state.range)].filter((f) => !now.has(f)) : [];
    if (!ca || made.length === 0) return [];
    return sets.all.flatMap((b): Candidate[] => {
      const cb = findCard(self, b);
      const used = cb ? enabledBy(cb, made, now, self) : null;
      return cb && used && pairsFor(self, [ca, cb], tier)
        ? [{ sequence: [a, b], relies: [[], used] }]
        : [];
    });
  });
}

/** A single first card at the front, if it isn't among the singles already. */
function withSingle(singles: Candidate[], id: CardId): void {
  const plain = (c: Candidate) => c.sequence.length === 1 && c.target === undefined;
  if (!singles.some((c) => plain(c) && c.sequence[0] === id)) {
    singles.unshift({ sequence: [id], relies: [[]] });
  }
}

/** What a mind of this tier scores from here, singles first. */
export function candidatesFor(
  state: PlanState,
  self: PlanFighter,
  {
    tier,
    keep,
    rank,
  }: {
    readonly tier: Tier;
    readonly keep?: CardId | undefined;
    /** The first lines best first, by the search's glance. */
    readonly rank: (first: readonly Line[]) => Line[];
  },
): {
  readonly candidates: Candidate[];
  readonly all: readonly CardId[];
  /** What the fighter would play now without planning, when it can be played. */
  readonly usual: CardId | undefined;
} {
  const all = actionsOf(self);
  const now = asRound(state);
  const first = all.filter((id) => fromSlot(self, now, { card: id }) !== null);
  // Each card, then each at every other foe it could go for (`targets.ts`), ranked as one list.
  // The plain cards come first, so the aimed lines take only the glance's room left over.
  const others = otherTargets(state, self);
  const lines: Line[] = [
    ...first.map((id) => ({ sequence: [id] })),
    ...first.flatMap((id) => others(id).map((target) => ({ sequence: [id], target }))),
  ];
  const singles = rank(lines)
    .slice(0, tier.firstK)
    .map((line): Candidate => ({ ...line, relies: [[]] }));
  // The next step of a plan already held is what it would do anyway; else its plan of cards.
  // An objective never proposes moves: it only weighs what the look finds (`value.ts`).
  const anyway = keep ?? cardId(plannedPlay(self, now).card);
  const usual = first.includes(anyway) ? anyway : undefined;
  if (usual !== undefined) withSingle(singles, usual);
  return { candidates: [...singles, ...pairs(state, self, tier, { first, all })], all, usual };
}
