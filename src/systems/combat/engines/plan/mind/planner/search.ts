import type { CardId, PlanState } from '../../state';
import { candidatesFor, type Candidate } from './candidates';
import type { Fact } from './facts';
import { forwardFrom, type Line } from './forward';
import { meanOver, mindView } from './mindView';
import { HORIZON } from './ladder';
import { worthOf } from './value';

/**
 * The planner (`docs/design/combat-ai-plan.md` Part 7): the best short sequence of a fighter's own
 * cards towards the objective it holds, as its mind sees the fight. Each candidate (`candidates.ts`)
 * is played out in the real engine (`forward.ts`) over a few seeds of the mind's own, two
 * exchanges deep with its default plan playing on, and valued by its objective (`value.ts`). How
 * much it considers, and how true its read of the others is, comes from its tier (`ladder.ts`);
 * how many exchanges it may simulate comes from the round's budget. It sees the others only as it
 * could know them (`fair.ts`): never an opponent's real plan, nor a card it hasn't seen. No combination is written
 * anywhere: what it plays is what scored best.
 */

export interface PlanRequest {
  readonly state: PlanState;
  readonly selfId: string;
  /** Simulated exchanges it may spend. */
  readonly budget: number;
  /** Where its own seeds start (from the fight, never its Rng). */
  readonly seedBase: number;
  /** The next step of a plan it already holds: what it would do anyway, kept unless beaten. */
  readonly keep?: CardId;
}

export interface Planned {
  readonly sequence: readonly CardId[];
  /** Whom the first card goes for, when the look chose someone it wouldn't go for anyway. */
  readonly target?: string;
  readonly value: number;
  readonly relies: readonly (readonly Fact[])[];
  /** Real exchanges it simulated. */
  readonly simulated: number;
  /** What it weighed, for the decision log: its best look, what it would do anyway, how many. */
  readonly weighed: Weighed;
}

/** A plan's first card and what the look made it worth. */
export interface Looked {
  readonly card: CardId;
  readonly value: number;
}

export interface Weighed {
  readonly best: Looked;
  readonly usual?: Looked;
  readonly tried: number;
}

const lookOf = (c: Scored): Looked => ({
  card: c.sequence.join('>') + (c.target === undefined ? '' : `@${c.target}`),
  value: c.value,
});

interface Scored extends Candidate {
  /** Its worth over the seeds: every candidate is played on the same seeds. */
  readonly value: number;
}

export function planFor(request: PlanRequest): Planned | undefined {
  const seen = mindView(request.state, request.selfId);
  if (!seen) return undefined;
  const { tier, view, self, mind } = seen;
  const forward = forwardFrom(view, request.selfId, request.seedBase);
  const glancedAt = new Set<string>();
  const rank = (first: readonly Line[]) =>
    glanced(first, request.budget, (line) => {
      glancedAt.add(firstKey(line));
      return worthOf(view, forward.leaf(line, 1, 0), mind);
    });
  const { candidates, all, usual } = candidatesFor(view, self, { tier, keep: request.keep, rank });
  if (candidates.length === 0) return undefined;
  // As many candidates as one seed each affords, then as many seeds as the budget allows.
  // A glanced card's first exchange on the first seed is already played, and the look reuses it.
  const paid = new Set(candidates.map(firstKey).filter((key) => glancedAt.has(key))).size;
  const room = Math.max(HORIZON, request.budget - forward.played() + paid);
  const affordable = candidates.slice(0, Math.max(1, Math.floor(room / HORIZON)));
  const rollouts = Math.max(
    1,
    Math.min(tier.rollouts, Math.floor(room / (affordable.length * HORIZON))),
  );
  const score = (c: Candidate): Scored => ({
    ...c,
    value: meanOver(rollouts, (seed) =>
      worthOf(view, forward.leaf(c, Math.max(HORIZON, c.sequence.length), seed), mind),
    ),
  });
  const scored = affordable.map(score);
  const widened = tier.widthOne
    ? widen(scored, all, { score, room: request.budget - forward.played() })
    : [];
  // The look decides: what it scores best is played. What they'd do anyway is one of the
  // candidates, and keeps a tie, so a plan held isn't dropped for an equal.
  const anywayLine = (c: Scored) =>
    c.sequence.length === 1 && c.sequence[0] === usual && c.target === undefined;
  const isUsual = (c: Scored) => (anywayLine(c) ? 1 : 0);
  const ranked = [...scored, ...widened].sort(
    (a, b) => b.value - a.value || isUsual(b) - isUsual(a),
  );
  const best = ranked[0];
  if (!best) return undefined;
  const anyway = ranked.find(anywayLine);
  const weighed = {
    best: lookOf(best),
    ...(anyway ? { usual: lookOf(anyway) } : {}),
    tried: ranked.length,
  };
  return { ...best, simulated: forward.played(), weighed };
}

/** A line's first exchange, as the forward model keeps it: its first card and whom at. */
const firstKey = (line: Line): string => `${line.target ?? ''}|${line.sequence[0] ?? ''}`;

/**
 * The shortlist's one estimate: every card the fighter could play now, at each foe it could go
 * for, played one exchange ahead on one seed and scored as the look scores (the full look reuses
 * that exchange). Half the budget at most goes on it; lines past that keep their order, after
 * those glanced at.
 */
export function glanced<T>(first: readonly T[], budget: number, glance: (line: T) => number): T[] {
  const room = Math.max(1, Math.floor(budget / 2));
  const looked = first.slice(0, room).map((line) => ({ line, value: glance(line) }));
  looked.sort((a, b) => b.value - a.value);
  return [...looked.map((l) => l.line), ...first.slice(room)];
}

/** The best first card tried with every follow-up, while the budget lasts. */
function widen(
  scored: readonly Scored[],
  all: readonly CardId[],
  { score, room }: { score: (c: Candidate) => Scored; room: number },
): Scored[] {
  const top = [...scored].sort((a, b) => b.value - a.value)[0]?.sequence[0];
  if (top === undefined || room <= 0) return [];
  const tried = new Set(scored.map((c) => c.sequence.join('|')));
  return all
    .filter((b) => !tried.has(`${top}|${b}`))
    .slice(0, Math.floor(room / HORIZON))
    .map((b) => score({ sequence: [top, b], relies: [[], []] }));
}
