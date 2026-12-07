/**
 * Which minds a bench's fights are played with. Foes think ahead in the game
 * (`engines/plan/mind/planner/`), but the pipeline plays every fight by instinct
 * (`CombatSetup.instinct`; the game's own fights through `defaultEngines` in `game/context.ts`):
 * thinking costs about eight times as much a fight. Thinking is run locally, on a machine with the
 * compute, with `npm run test:thinking` (`VITE_BENCH_THINKING=true`); what it showed is kept in
 * `docs/design/research/thinking-foes-findings.md`.
 */

/** Whether this run plays foes thinking, as the game does (`npm run test:thinking`). */
export const THINKING = import.meta.env.VITE_BENCH_THINKING === 'true';

/** The setup's minds: instinct, unless this run thinks. */
export function benchMinds(): { readonly instinct?: true } {
  return THINKING ? {} : { instinct: true };
}

/** No time limit: a thinking run takes as long as it takes (`npm run test:thinking`). */
const THINKING_LIMIT_MS = 3_600_000;

/**
 * How much slower than a quiet machine a bench may run before its limit calls it hung. A shared CI
 * runner, its cores hyperthreads and every one busy, plays a bench about twice as slowly as a
 * quiet machine; a limit is there to catch a fight that never ends, never a busy runner.
 */
const RUNNER_HEADROOM = 3;

/**
 * A bench test's time limit, given how long it takes on a quiet machine. The limits are set for
 * instinct, so a thinking run lifts them; otherwise a slow thinking fight reads as a timeout and
 * hides what it actually found.
 */
export function benchTimeout(instinctMs: number): number {
  return THINKING ? THINKING_LIMIT_MS : instinctMs * RUNNER_HEADROOM;
}
