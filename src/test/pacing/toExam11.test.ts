import {
  keenRunsFor,
  matesReady,
  nominatedBy,
  SAVE_RUNS_MS,
  teamsWithSwaps,
  wholeTeams,
} from './teamsToExam';

/**
 * The save of seed 11 on the road to the exam (`teamsToExam.ts`): eight keen runs. Here
 * both teammates' talents reach C: whole teams by the third exam in seven runs.
 * The floors hold what is reached and may only rise. A keen player not put forward by the
 * second exam drills an art their sensei's standard doesn't count for them (decision 4 wants
 * them all).
 */

/** Of the eight keen players, at least this many put forward by the second exam. */
const NOMINATED_BY_SECOND = 5;
/** Of their sixteen teammates, at least this many able to sit by the second exam. */
const MATES_READY_BY_SECOND = 16;
/** Of the eight runs, at least this many with a whole team able to sit by the third exam. */
const WHOLE_TEAMS_BY_THIRD = 7;
/** Of the eight runs, at least this many able to sit by the third exam, swaps included. */
const TEAMS_WITH_SWAPS_BY_THIRD = 7;

describe('pacing: whole teams to the exam, seed 11', () => {
  it(
    'the keen player and their teammates are ready by the second exam, teams by the third',
    () => {
      const { second, third } = keenRunsFor(11);
      expect(nominatedBy(second)).toBeGreaterThanOrEqual(NOMINATED_BY_SECOND);
      expect(matesReady(second)).toBeGreaterThanOrEqual(MATES_READY_BY_SECOND);
      expect(wholeTeams(third)).toBeGreaterThanOrEqual(WHOLE_TEAMS_BY_THIRD);
      expect(teamsWithSwaps(third)).toBeGreaterThanOrEqual(TEAMS_WITH_SWAPS_BY_THIRD);
    },
    SAVE_RUNS_MS,
  );
});
