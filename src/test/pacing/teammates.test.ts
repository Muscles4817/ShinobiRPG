import { createNewGame, type GameState } from '@/game';
import { personReadinessLine } from '@/game/exam/kitReadiness';
import { readinessShortfall, readinessStandard } from '@/game/exam/readiness';
import { findPerson } from '@/game/people/cast';
import { peopleGrown } from '@/game/people/progress';
import { act, ctx, draft } from '@/test/gameFixtures';

/**
 * PACING YOUR TEAMMATES
 *
 * How soon your teammates are ready for the chūnin exam on time alone: their daily drills (one
 * towards their goal) and your sensei's weekly lesson, in the original pack, for six saves and
 * both senseis each is offered (`docs/design/genin-growth-plan.md`, decision 4). Every teammate
 * whose talent reaches what they are judged on is ready by the third exam; the six who aren't
 * are decision 6's. These floors hold what is reached and may only rise.
 */

const SEEDS = [11, 22, 33, 44, 55, 66];
const SENSEI_OPTIONS = [0, 1];
/** The original pack's third exam: season 0, day 7, of the second year. */
const THIRD_EXAM_DAY = 175;
/** Days between readings: a week. */
const STEP = 7;
/** Of the 24 teammates, at least this many ready by the third exam (before the goal drill: 7). */
const READY_BY_THIRD_EXAM = 18;
/** Of the 12 teams, at least this many with both teammates ready by then (before: 0). */
const TEAMS_READY_BY_THIRD_EXAM = 6;

function teamFor(seed: number, option: number): GameState {
  const fresh = createNewGame({ draft: draft(), seed }, ctx);
  const assigned = act(fresh, { type: 'assignTeam' }, ctx);
  const senseiId = assigned.people.team?.senseiOptions[option] ?? '';
  return act(assigned, { type: 'chooseSensei', senseiId }, ctx);
}

function isReady(state: GameState, id: string): boolean {
  const person = findPerson(state, ctx, id);
  if (!person) throw new Error(`no teammate ${id}`);
  const line = personReadinessLine(person, state, ctx);
  return readinessShortfall(line, readinessStandard(state, ctx)) === null;
}

/** How many of a team's two teammates are ready by the third exam. */
function readyByThirdExam(seed: number, option: number): number {
  let state = teamFor(seed, option);
  const ids = state.people.team?.teammateIds ?? [];
  const ready = new Set<string>();
  for (let day = state.time.day; day <= THIRD_EXAM_DAY; day += STEP) {
    state = { ...state, time: { ...state.time, day } };
    state = { ...state, people: peopleGrown(state, ctx) };
    for (const id of ids) if (isReady(state, id)) ready.add(id);
  }
  return ready.size;
}

describe('pacing: your teammates', () => {
  const teams = SEEDS.flatMap((seed) =>
    SENSEI_OPTIONS.map((option) => readyByThirdExam(seed, option)),
  );

  it('most teammates are ready by the third exam', () => {
    expect(teams.reduce((sum, n) => sum + n, 0)).toBeGreaterThanOrEqual(READY_BY_THIRD_EXAM);
  });

  it('a good share of teams can sit it whole', () => {
    expect(teams.filter((n) => n === 2).length).toBeGreaterThanOrEqual(TEAMS_READY_BY_THIRD_EXAM);
  });
});
