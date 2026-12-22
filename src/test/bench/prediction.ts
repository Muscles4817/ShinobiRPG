import { createRng } from '@/core';
import { createPlanEngine, type CombatState } from '@/systems/combat';
import { alive } from '@/systems/combat/rules/body';
import { roundBudget, TIERS, HORIZON } from '@/systems/combat/engines/plan/mind/planner/ladder';
import { forwardFrom, silent } from '@/systems/combat/engines/plan/mind/planner/forward';
import { planFor } from '@/systems/combat/engines/plan/mind/planner/search';
import { bandOf } from '@/systems/combat/engines/plan/distance';
import { byIntent, intendedCard } from '@/systems/combat/engines/plan/intent';
import { holdsNow } from '@/systems/combat/engines/plan/mind/planner/facts';
import { decode, type PlanFighter, type PlanState } from '@/systems/combat/engines/plan/state';
import { statTier } from '@/systems/stats';

import { GRADE_MIDPOINT, toSetup, type FighterSpec } from './fighters';
import { castMember, type CastId } from './matrixCast';
import { STALEMATE_EXCHANGES } from './runner';

/**
 * The prediction check (`docs/design/combat-ai-plan.md` Part 12, forward model drift): what a
 * thinking fighter's look ahead expected of the next two exchanges, against what then happened in
 * the fight. Nothing in the planner is hooked: the fight is recorded state by state, the state each
 * decision was made from is rebuilt (the exchange just fought, before anyone announced), and the
 * planner's own exported search (`planFor`) and forward model (`forwardFrom`) are run on it again
 * with the seeds and budget it had. A rebuilt decision counts only if it chose the card the fight
 * saw announced, so a drift in how this file rebuilds it shows up as a low match rate, not as a
 * wrong gap. Both fighters are sharp (intellect A: no blur in their read of the other), so the gap
 * is the forward model's alone.
 */

/** A cast member at chūnin, sharp: intellect A, whose read of the other has no blur. */
export function sharp(id: CastId): FighterSpec {
  const spec = castMember(id, 'chunin');
  return { ...spec, stats: { ...spec.stats, intellect: GRADE_MIDPOINT.A } };
}

/** One watched bout's states, from the first announcement to the end, both sides thinking. */
export function recorded(a: CastId, b: CastId, seed: number): readonly PlanState[] {
  const engine = createPlanEngine();
  const rng = createRng(seed);
  let state: CombatState = engine.start(
    {
      player: toSetup(sharp(a), 'player'),
      allies: [],
      enemies: [toSetup(sharp(b), 'foe')],
      canFlee: false,
      watch: true,
    },
    rng,
  );
  const states = [decode(state)];
  for (let n = 0; n < STALEMATE_EXCHANGES && !engine.outcome(state); n++) {
    const next = engine.act(state, { optionId: 'next' }, rng);
    if (!next.ok) throw new Error(next.error);
    state = next.value;
    states.push(decode(state));
  }
  return states;
}

/** As `think.ts` seeds a mind's look: from the fight's exchange and who it is. */
function seedBase(state: PlanState, id: string): number {
  let h = (state.round * 8 + state.exchange) * 2654435761;
  for (const ch of id) h = Math.imul(h ^ ch.charCodeAt(0), 16777619);
  return (h >>> 0) % 1_000_000;
}

const tierOf = (f: PlanFighter) => TIERS[statTier(f.attributes.intellect).grade];

/** As `think.ts` shares the look's budget among the minds thinking. */
function budgetOf(state: PlanState, f: PlanFighter): number {
  const thinkers = state.fighters.filter((x) => byIntent(x) && alive(x) && x.stunned === 0);
  const weights = thinkers.filter((x) => x.thinks).reduce((sum, x) => sum + tierOf(x).weight, 0);
  const budget = roundBudget(state.fighters.filter(alive).length);
  return Math.max(1, Math.floor((budget * tierOf(f).weight) / Math.max(1, weights)));
}

/** As `think.ts` keeps a held plan's next step, while it can still be played and what it relied on came true. */
function heldStep(state: PlanState, f: PlanFighter): string | undefined {
  const plan = f.planned;
  const step = plan?.steps[plan.next];
  if (!plan || step === undefined) return undefined;
  if (!intendedCard(f, { [f.id]: step }, bandOf(state, f))) return undefined;
  const facts = holdsNow(state, f);
  return (plan.relies[plan.next] ?? []).every((fact) => facts.has(fact)) ? step : undefined;
}

/**
 * The state a decision was made from, rebuilt from the states either side of an exchange: the
 * fight after it, with the intents and held plans as they stood before anyone announced again.
 */
function decidedFrom(before: PlanState, after: PlanState): PlanState {
  const fighters = after.fighters.map((f) => {
    const was = before.fighters.find((x) => x.id === f.id);
    const { planned: _now, facedKillers: _faced, ...rest } = f;
    return {
      ...rest,
      ...(was?.planned ? { planned: was.planned } : {}),
      ...(was?.facedKillers ? { facedKillers: was.facedKillers } : {}),
    };
  });
  return { ...after, intents: before.intents, fighters };
}

/** Health and chakra, each a share of the whole. */
export interface Pools {
  readonly health: number;
  readonly chakra: number;
}

function poolsOf(state: PlanState, id: string): Pools {
  const f = state.fighters.find((x) => x.id === id);
  if (!f) return { health: 0, chakra: 0 };
  return {
    health: Math.max(0, f.health) / f.maxHealth,
    chakra: f.maxChakra > 0 ? f.chakra / f.maxChakra : 1,
  };
}

/** What a look expected one fighter's pools to be after an exchange, and what they were. */
export interface Expected {
  /** The mean over the look's seeds. */
  readonly expected: Pools;
  /** How far the look's own seeds sat from their mean, on average (its spread in health). */
  readonly spread: number;
  readonly real: Pools;
}

/** One decision checked: for the thinker and the other, after one exchange and after two. */
export interface Checked {
  /** The rebuilt look chose the card the fight saw announced. */
  readonly matched: boolean;
  readonly self: readonly Expected[];
  readonly other: readonly Expected[];
}

const mean = (xs: readonly number[]) => xs.reduce((s, x) => s + x, 0) / Math.max(1, xs.length);

function expectedOf(leaves: readonly PlanState[], real: PlanState, id: string): Expected {
  const pools = leaves.map((s) => poolsOf(s, id));
  const health = mean(pools.map((p) => p.health));
  return {
    expected: { health, chakra: mean(pools.map((p) => p.chakra)) },
    spread: mean(pools.map((p) => Math.abs(p.health - health))),
    real: poolsOf(real, id),
  };
}

/** Whether `after` is `before` one exchange on, mid-fight. */
const oneOn = (before: PlanState, after: PlanState) =>
  after.round === before.round + 1 && before.phase === 'fight';

/**
 * Every decision of a thinker in a recorded fight that two real exchanges followed: the look
 * rebuilt at `states[k]` (made after the exchange from `states[k-1]`), against `states[k+1]` and
 * `states[k+2]`.
 */
export function checkedDecisions(states: readonly PlanState[]): Checked[] {
  const out: Checked[] = [];
  for (let k = 1; k + 2 < states.length; k++) {
    const [prev, now, one, two] = [states[k - 1], states[k], states[k + 1], states[k + 2]];
    if (!prev || !now || !one || !two || now.result) continue;
    if (!oneOn(prev, now) || !oneOn(now, one) || !oneOn(one, two)) continue;
    const decided = decidedFrom(prev, now);
    for (const f of decided.fighters.filter((x) => x.thinks && alive(x) && x.stunned === 0)) {
      const checked = checkOne(decided, f, { told: now, real: [one, two] });
      if (checked) out.push(checked);
    }
  }
  return out;
}

function checkOne(
  decided: PlanState,
  f: PlanFighter,
  { told, real }: { told: PlanState; real: readonly [PlanState, PlanState] },
): Checked | undefined {
  const base = seedBase(decided, f.id);
  const budget = budgetOf(decided, f);
  const keep = heldStep(decided, f);
  const request = { state: decided, selfId: f.id, budget, seedBase: base };
  const plan = planFor(keep === undefined ? request : { ...request, keep });
  const first = plan?.sequence[0];
  const other = decided.fighters.find((x) => x.id !== f.id);
  if (!plan || first === undefined || !other) return undefined;
  const forward = forwardFrom(silent(decided), f.id, base);
  // As many seeds as the look itself could afford (`search.ts`).
  const rollouts = Math.max(
    1,
    Math.min(tierOf(f).rollouts, Math.floor(budget / (plan.weighed.tried * HORIZON))),
  );
  const leavesAt = (steps: number) =>
    Array.from({ length: rollouts }, (_, seed) =>
      forward.leaf(
        {
          ...(plan.target === undefined ? {} : { target: plan.target }),
          sequence: plan.sequence.slice(0, steps),
        },
        steps,
        seed,
      ),
    );
  const leaves = [leavesAt(1), leavesAt(2)];
  return {
    matched: told.intents[f.id] === first,
    self: real.map((r, i) => expectedOf(leaves[i] ?? [], r, f.id)),
    other: real.map((r, i) => expectedOf(leaves[i] ?? [], r, other.id)),
  };
}
