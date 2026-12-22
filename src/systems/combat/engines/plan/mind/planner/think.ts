import type { Rng } from '@/core';
import { statTier } from '@/systems/stats';

import { alive } from '../../../../rules/body';
import type { Announcement } from '../../whyShape';
import { bandOf } from '../../distance';
import { cardId } from '../../cards';
import { asRound, byIntent, intendedCard, intentOf } from '../../intent';
import { plannedPlay } from '../../priority';
import type { PlanFighter, PlanState } from '../../state';
import { rounded, type Reason } from '../../whyShape';
import type { HeldPlan } from '../shape';
import { holdsNow } from './facts';
import { roundBudget, TIERS } from './ladder';
import { planFor, type Weighed } from './search';

/**
 * Foes who think ahead, and when they do it (`docs/design/combat-ai-plan.md` Part 8): a mind
 * thinks before every exchange, playing its options out in the engine. A plan it already holds
 * (a combination: hide, then strike) is tried again: its next step is what it would do anyway,
 * kept unless a fresh look scores something better (`search.ts`). A step that can no
 * longer be played, or that relied on something that didn't come true, is let go. Foes who
 * don't think announce as they always have (`intentOf`).
 */

/** The seeds a mind plans with, from the fight's exchange and who it is, never the fight's Rng. */
export function seedBase(state: PlanState, id: string): number {
  let h = (state.round * 8 + state.exchange) * 2654435761;
  for (const ch of id) h = Math.imul(h ^ ch.charCodeAt(0), 16777619);
  return (h >>> 0) % 1_000_000;
}

const tierOf = (f: PlanFighter) => TIERS[statTier(f.attributes.intellect).grade];

/** A held plan's next step, while it can still be played and what it relied on came true. */
function heldStep(state: PlanState, f: PlanFighter, plan: HeldPlan | undefined): string | null {
  const step = plan?.steps[plan.next];
  if (!plan || step === undefined) return null;
  if (!intendedCard(f, { [f.id]: step }, bandOf(state, f))) return null;
  const facts = holdsNow(state, f);
  const relied = plan.relies[plan.next] ?? [];
  return relied.every((fact) => facts.has(fact)) ? step : null;
}

/**
 * Traced, what the thinking weighed: the rule beneath it (what the fighter's plan would have
 * played without thinking, `plannedPlay`, which touches no Rng) and the look's values. Untraced,
 * nothing is worked out for it.
 */
function reasonsOf(state: PlanState, f: PlanFighter, weighed: Weighed): readonly Reason[] {
  if (!state.decisions) return [];
  const beneath = plannedPlay(f, asRound(state));
  return [
    { k: 'rule', why: beneath.why, card: cardId(beneath.card) },
    {
      k: 'planner',
      best: weighed.best.card,
      bestV: rounded(weighed.best.value),
      ...(weighed.usual ? { usual: weighed.usual.card, usualV: rounded(weighed.usual.value) } : {}),
      tried: weighed.tried,
    },
  ];
}

function thought(
  state: PlanState,
  f: PlanFighter,
  { rng, budget }: { rng: Rng; budget: number },
): Announcement {
  const step = heldStep(state, f, f.planned);
  const request = { state, selfId: f.id, budget, seedBase: seedBase(state, f.id) };
  const plan = planFor(step === null ? request : { ...request, keep: step });
  const first = plan?.sequence[0];
  if (!plan || first === undefined) return intentOf(state, f, rng);
  const reasons = reasonsOf(state, f, plan.weighed);
  const traced = {
    ...(reasons.length > 0 ? { reasons } : {}),
    ...(plan.target === undefined ? {} : { target: plan.target }),
  };
  // The fresh look kept the step it held: the plan goes on.
  if (f.planned && step !== null && plan.sequence.length === 1 && first === step) {
    const planned = { ...f.planned, next: f.planned.next + 1 };
    return { card: step, why: 'plan-step', planned, ...traced };
  }
  const held: HeldPlan = { steps: plan.sequence, next: 1, round: state.round, relies: plan.relies };
  return { card: first, why: 'planned', planned: held, ...traced };
}

/**
 * The exchanges each thinker among those who choose may simulate: the round's budget shared by
 * how much each mind takes in (`ladder.ts`).
 */
export function budgetShares(
  state: PlanState,
  choosing: readonly PlanFighter[],
  share = 1,
): (f: PlanFighter) => number {
  const weights = choosing.filter((f) => f.thinks).reduce((sum, f) => sum + tierOf(f).weight, 0);
  const budget = roundBudget(state.fighters.filter(alive).length) * share;
  return (f) => Math.max(1, Math.floor((budget * tierOf(f).weight) / Math.max(1, weights)));
}

/**
 * What every standing foe (and, in a bout only watched, everyone who thinks) means to do next
 * exchange, thinking fighters by their plans.
 */
export function foresee(state: PlanState, rng: Rng): Readonly<Record<string, Announcement>> {
  const foes = state.fighters.filter((f) => byIntent(f) && alive(f) && f.stunned === 0);
  const shareOf = budgetShares(state, foes);
  return Object.fromEntries(
    foes.map((f) => [
      f.id,
      f.thinks ? thought(state, f, { rng, budget: shareOf(f) }) : intentOf(state, f, rng),
    ]),
  );
}

/**
 * Every foe thinks ahead, unless a bench keeps everyone to instinct (`CombatSetup.instinct`); in a bout only
 * watched, so does everyone on your side, or the two sides would not be fighting with the same
 * minds. A fight you plan yourself keeps your side to the plans you set.
 */
export function withThinking(
  fighters: readonly PlanFighter[],
  { on, watched }: { on: boolean; watched: boolean },
): PlanFighter[] {
  if (!on) return [...fighters];
  const thinks = (f: PlanFighter) => f.side === 'enemy' || watched;
  return fighters.map((f) => (thinks(f) ? { ...f, thinks: true as const } : f));
}
