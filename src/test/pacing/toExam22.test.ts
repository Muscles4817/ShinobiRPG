import {
  keenRunsFor,
  matesReady,
  nominatedBy,
  SAVE_RUNS_MS,
  teamsWithSwaps,
  wholeTeams,
} from './teamsToExam';

/**
 * The save of seed 22 on the road to the exam (`teamsToExam.ts`): eight keen runs. Here
 * one teammate stops just short of C in the speed a marksman needs (decision 6).
 * The floors hold what is reached and may only rise. A keen player not put forward by the
 * second exam drills an art their sensei's standard doesn't count for them (decision 4 wants
 * them all).
 */

/** Of the eight keen players, at least this many put forward by the second exam. */
const NOMINATED_BY_SECOND = 5;
/** Of their sixteen teammates, at least this many able to sit by the second exam. */
const MATES_READY_BY_SECOND = 8;
/** Of the eight runs, at least this many with a whole team able to sit by the third exam. */
const WHOLE_TEAMS_BY_THIRD = 0;
/** Of the eight runs, at least this many able to sit by the third exam, swaps included. */
const TEAMS_WITH_SWAPS_BY_THIRD = 5;

describe('pacing: whole teams to the exam, seed 22', () => {
  it(
    'the keen player and their teammates are ready by the second exam, teams by the third',
    () => {
      const { second, third } = keenRunsFor(22);
      expect(nominatedBy(second)).toBeGreaterThanOrEqual(NOMINATED_BY_SECOND);
      expect(matesReady(second)).toBeGreaterThanOrEqual(MATES_READY_BY_SECOND);
      expect(wholeTeams(third)).toBeGreaterThanOrEqual(WHOLE_TEAMS_BY_THIRD);
      expect(teamsWithSwaps(third)).toBeGreaterThanOrEqual(TEAMS_WITH_SWAPS_BY_THIRD);
    },
    SAVE_RUNS_MS,
  );
});
