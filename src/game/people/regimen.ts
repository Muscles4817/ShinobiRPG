import { hashUnit } from '@/core';
import type { PersonDef } from '@/content';
import type { StatDelta, StatId } from '@/systems/stats';
import type { Discipline } from '@/systems/techniques';
import { DAYS_PER_WEEK } from '@/systems/time';

/**
 * What a day's practice works, for anyone: a session with a teacher (yours, and your
 * teammates' weekly lesson) and a genin's own daily routine. Gains here are base weights; the
 * growth formula (solo or teacher efficiency × aptitude × teaching factor) turns them into points.
 */

const LESSON_GAIN = 1.5;
const LESSON_SUPPORT_GAIN = 0.6;

/** The body or mind stat each discipline's practice also works. */
const SUPPORT_STAT: Readonly<Record<Discipline, StatId>> = {
  taijutsu: 'strength',
  ninjutsu: 'chakraControl',
  genjutsu: 'perception',
  kenjutsu: 'speed',
  fuuinjutsu: 'intellect',
};

/** A lesson in the sensei's specialty and the stat that supports it. */
function lessonGains(specialty: Discipline): StatDelta {
  return { [specialty]: LESSON_GAIN, [SUPPORT_STAT[specialty]]: LESSON_SUPPORT_GAIN };
}

function isDiscipline(stat: StatId): stat is Discipline {
  return stat in SUPPORT_STAT;
}

/** A session with a teacher in one stat: an art also works its support stat. */
export function sessionGains(stat: StatId): StatDelta {
  return isDiscipline(stat) ? lessonGains(stat) : { [stat]: LESSON_GAIN };
}

/** A genin takes about one day in this many off. */
const REST_DAY_CHANCE = 0.15;
/** Drills a genin does on a training day, about as many as a keen player fits in. */
const SESSIONS_PER_DAY = 4;
/**
 * Of those, how many go to their goal while they have one; the rest to their specialty. Two
 * gets an ordinary teammate ready by the second exam (`src/test/pacing/teammates.test.ts`).
 */
const GOAL_SESSIONS = 2;
const SPECIALTY_SESSION = 1.2;
const SUPPORT_SESSION = 0.5;
const BODY_SESSION = 0.6;
/** One of these gets the body work on any given day. */
const BODY_STATS: readonly StatId[] = ['strength', 'speed', 'stamina'];

/** Which day of whose save, and what the genin is working towards that day. */
export interface DrillDay {
  readonly seed: number;
  readonly day: number;
  /**
   * The stat their readiness shortfall names (`goal.ts`), or null once they are ready. Asked
   * only on a training day: reading readiness is the dear part of a genin's day.
   */
  readonly goal: () => StatId | null;
}

/**
 * What a genin drills on a given day: their specialty, its support stat and one body stat, with
 * `GOAL_SESSIONS` drills moved from the specialty to their goal while they have one; nothing on a day off.
 * A hash of the save's seed, the day and the person, so it never touches the game's dice.
 */
export function dailyRegimen(person: PersonDef, { seed, day, goal }: DrillDay): StatDelta {
  if (hashUnit(seed, day, person.id, 'rest') < REST_DAY_CHANCE) return {};
  const body = BODY_STATS[Math.floor(hashUnit(seed, day, person.id, 'body') * BODY_STATS.length)];
  const gains: Partial<Record<StatId, number>> = {};
  const add = (id: StatId | null | undefined, weight: number, sessions: number) => {
    if (id) gains[id] = (gains[id] ?? 0) + weight * sessions;
  };
  const aim = goal();
  const goalSessions = aim ? GOAL_SESSIONS : 0;
  add(body, BODY_SESSION, SESSIONS_PER_DAY);
  add(aim, SPECIALTY_SESSION, goalSessions);
  if (person.specialty) {
    add(person.specialty, SPECIALTY_SESSION, SESSIONS_PER_DAY - goalSessions);
    add(SUPPORT_STAT[person.specialty], SUPPORT_SESSION, SESSIONS_PER_DAY);
  }
  return gains;
}

/** Whether `day` is this pupil's weekly lesson day (each pupil has their own weekday). */
export function isLessonDay(personId: string, seed: number, day: number): boolean {
  const weekday = Math.floor(hashUnit(seed, personId, 'lesson') * DAYS_PER_WEEK);
  return day % DAYS_PER_WEEK === weekday;
}
