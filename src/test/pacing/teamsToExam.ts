import type { GameState } from '@/game';
import { createNewGame } from '@/game';
import {
  mayBeReplaced,
  nominationBlocker,
  replacementCandidates,
  teammateBlocker,
} from '@/game/exam/entry';
import { requirePerson } from '@/game/people/cast';
import type { StatId } from '@/systems/stats';
import { ctx, draft, formTeam } from '@/test/gameFixtures';

import { benchTimeout } from '../bench/minds';

import { playFocused, type FocusPlan } from './focusedPlayer';

/**
 * PACING TO THE EXAM
 *
 * Whole teams on the road to the chūnin exam (`docs/design/genin-growth-plan.md`, decision 4):
 * a keen player (drills every day, a job every other day, every teacher they can get, their
 * sensei's assignment followed) in the original pack, for both senseis a save offers and four
 * focuses: eight runs to the third exam per save, one save per test file so they run side by
 * side. On the second and third exam days it reads what the exam notice says: whether your sensei
 * puts you forward, and which teammates can sit it. This replaces the scratch test of
 * `docs/design/research/nomination-timing.md`, where no team entered any exam.
 */

const SENSEI_OPTIONS = [0, 1];
const FOCUSES: readonly (readonly [StatId, string])[] = [
  ['taijutsu', 'post-kicks'],
  ['ninjutsu', 'seal-drills'],
  ['kenjutsu', 'blade-forms'],
  ['genjutsu', 'lantern-watching'],
];
/** The original pack's second and third exams. */
const EXAM_DAYS = [119, 175] as const;

/** Living a save's eight runs to the third exam takes about forty seconds alone. */
export const SAVE_RUNS_MS = benchTimeout(120_000);

/** What the exam notice says on an exam day: put forward, and how many teammates can sit. */
export interface ExamDayReading {
  readonly nominated: boolean;
  readonly matesReady: number;
  /** Whether every teammate who can't sit it may be replaced, with a genin to sit in for each. */
  readonly swapsCover: boolean;
}

/** What a save's eight keen runs reached by each exam. */
export interface SaveReadings {
  readonly second: readonly ExamDayReading[];
  readonly third: readonly ExamDayReading[];
}

/** The notice's own rules, read even when you are away on a job and the board isn't shown. */
function readExamDay(state: GameState): ExamDayReading {
  const mates = (state.people.team?.teammateIds ?? []).map((id) => requirePerson(state, ctx, id));
  const out = mates.filter((p) => teammateBlocker(state, ctx, p) !== null);
  return {
    nominated: nominationBlocker(state, ctx) === null,
    matesReady: mates.length - out.length,
    swapsCover:
      out.every((p) => mayBeReplaced(state, ctx, p)) &&
      replacementCandidates(state, ctx).length >= out.length,
  };
}

function keenRun(seed: number, option: number, [focus, drillId]: (typeof FOCUSES)[number]) {
  const plan: FocusPlan = {
    focus,
    drillId,
    missionEveryDays: 2,
    withTeachers: true,
    followsAssignment: true,
  };
  let state = formTeam(createNewGame({ draft: draft(), seed }, ctx), ctx, option);
  return EXAM_DAYS.map((examDay) => {
    state = playFocused(state, plan, examDay - state.time.day).state;
    return readExamDay(state);
  });
}

/** A save's eight keen runs, read on the second and third exam days. */
export function keenRunsFor(seed: number): SaveReadings {
  const runs = SENSEI_OPTIONS.flatMap((option) => FOCUSES.map((f) => keenRun(seed, option, f)));
  return { second: runs.map(([s]) => s!), third: runs.map(([, t]) => t!) };
}

/** How many runs were nominated by the second exam. */
export const nominatedBy = (readings: readonly ExamDayReading[]): number =>
  readings.filter((r) => r.nominated).length;

/** How many teammates could sit, over all runs. */
export const matesReady = (readings: readonly ExamDayReading[]): number =>
  readings.reduce((sum, r) => sum + r.matesReady, 0);

/** How many runs had a whole team able to sit: you put forward and both teammates ready. */
export const wholeTeams = (readings: readonly ExamDayReading[]): number =>
  readings.filter((r) => r.nominated && r.matesReady === 2).length;

/**
 * How many runs had a team able to sit, as it stands or with genin sitting in where your sensei
 * allows (or, once the team has been held back, relents: decision 6).
 */
export const teamsWithSwaps = (readings: readonly ExamDayReading[]): number =>
  readings.filter((r) => r.nominated && r.swapsCover).length;
