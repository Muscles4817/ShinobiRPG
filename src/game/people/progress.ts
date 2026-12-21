import { createRng, hashString } from '@/core';
import type { PersonDef } from '@/content';
import { combine } from '@/systems/modifiers';
import type { Discipline } from '@/systems/techniques';
import {
  applyTraining,
  limitsFor,
  STAT_IDS,
  type Aptitude,
  type Growth,
  type StatDelta,
  type StatId,
  type Stats,
} from '@/systems/stats';

import { rollCharacterAptitude } from '../aptitude';
import type { GameContext } from '../context';
import { driven } from '../rival/drive';
import type { Shortfall } from '../exam/readiness';
import type { GameState } from '../state';
import { everyone, findPerson } from './cast';
import { shortfallReader } from './goal';
import { dailyRegimen, isLessonDay, sessionGains } from './regimen';
import { teachingFactor } from './teachingFactor';
import type { People, PersonProgress } from './state';

/**
 * People's real stats, and how genin grow on their own. Everyone starts from the stats on
 * their `PersonDef`; genin then train every day (`dailyRegimen`, two drills of it towards their
 * goal: `goal.ts`) through the same formula as the player (solo efficiency by grade × aptitude × their traits, up to their natural limits), and your teammates also get
 * your sensei's weekly lesson (the teacher rule, as yours). Days are caught up lazily, like the jobs board, from a hash of
 * the save's seed: growing never touches the game's dice.
 */

/** A session with you in the stat a genin's goal drill works on is worth this many of another. */
export const GOAL_SESSION_BONUS = 1.5;

/** After a long gap, only this many days of training are caught up. */
const MAX_CATCH_UP_DAYS = 60;
const CLANLESS = 'none';

/** Only genin are still growing; adults stay as they are written. */
export function growsOnTheirOwn(person: PersonDef): boolean {
  return person.rank === 'genin';
}

/** A person's stats right now. */
export function personStats(person: PersonDef, state: GameState): Stats {
  return state.people.progress[person.id]?.stats ?? person.stats;
}

/**
 * A person's talent: authored or stored at generation; otherwise rolled from their id with the
 * same odds as a character's (by clan), so it is the same in every save.
 */
export function personAptitude(person: PersonDef, ctx: GameContext): Aptitude {
  if (person.aptitude) return person.aptitude;
  const clan = ctx.content.clans.require(person.clanId ?? CLANLESS);
  return rollCharacterAptitude(createRng(hashString(person.id)), clan);
}

function growthOf(person: PersonDef, ctx: GameContext, teacher = 1): Growth {
  const traits = person.traitIds.flatMap((id) => ctx.content.traits.get(id) ?? []);
  const mods = combine(traits.map((t) => t.modifiers));
  const aptitude = personAptitude(person, ctx);
  const scale = Object.fromEntries(
    STAT_IDS.map((id) => [id, aptitude[id] * mods.growth[id] * teacher]),
  );
  const limits = limitsFor(aptitude, mods.limitBonus, person.stats);
  return { scale, floors: mods.soloFloors, limits };
}

/** The sensei who gives this person a weekly lesson: yours, if they are your teammate. */
interface WeeklyLesson {
  /** The sensei's own stats, which a lesson is taught against. */
  readonly teachers: Stats;
  readonly specialty: Discipline;
  readonly growth: Growth;
}

/**
 * Your teammates' lesson: grown by the teacher rule against the sensei's own stats and
 * teaching factor, as yours is. It works what the sensei wants of them (their goal), or the
 * sensei's specialty once they are ready.
 */
function weeklyLesson(state: GameState, ctx: GameContext, person: PersonDef): WeeklyLesson | null {
  const team = state.people.team;
  if (!team?.senseiId || !team.teammateIds.includes(person.id)) return null;
  const sensei = findPerson(state, ctx, team.senseiId);
  const specialty = sensei?.sensei?.specialty;
  if (!sensei || !specialty) return null;
  const growth = growthOf(person, ctx, teachingFactor(sensei));
  return { teachers: personStats(sensei, state), specialty, growth };
}

/** A lesson in one stat, taught against the sensei's own grade in it. */
function lessonIn(lesson: WeeklyLesson, stat: StatId) {
  const gains = sessionGains(stat);
  const teachers = Object.fromEntries(
    Object.keys(gains).map((id) => [id, lesson.teachers[id as StatId]]),
  );
  return { gains, growth: { ...lesson.growth, teachers } };
}

/** Who a genin grows towards: their talent and limits, looked up once. */
function growingGenin(person: PersonDef, ctx: GameContext, limits = growthOf(person, ctx).limits) {
  return { person, aptitude: personAptitude(person, ctx), limits };
}

/**
 * What a genin is working towards today, as their goal drill reads it: what they lack, and the
 * stat they work. Null once they are ready, or for anyone who doesn't grow on their own.
 * `teammate` judges them by your sensei's standard whether or not they are on your team yet.
 */
export function shortfallToday(
  state: GameState,
  ctx: GameContext,
  person: PersonDef,
  teammate?: boolean,
): Shortfall | null {
  if (!growsOnTheirOwn(person)) return null;
  const read = shortfallReader(state, ctx, growingGenin(person, ctx), teammate);
  return read(personStats(person, state));
}

function caughtUp(
  state: GameState,
  ctx: GameContext,
  person: PersonDef,
  from: PersonProgress,
): PersonProgress {
  const through = state.time.day - 1;
  const { seed } = state.board;
  const solo = growthOf(person, ctx);
  const lesson = weeklyLesson(state, ctx, person);
  const shortfallOf = shortfallReader(state, ctx, growingGenin(person, ctx, solo.limits));
  const goalOf = (stats: Stats) => shortfallOf(stats)?.stat ?? null;
  let stats = from.stats;
  const first = Math.max(from.lastGrownDay + 1, through - MAX_CATCH_UP_DAYS + 1);
  for (let day = first; day <= through; day++) {
    const today = stats;
    const drills = dailyRegimen(person, { seed, day, goal: () => goalOf(today) });
    const regimen = driven(state, person.id, stats, drills);
    stats = applyTraining(stats, regimen, solo);
    if (lesson && isLessonDay(person.id, seed, day)) {
      const taught = lessonIn(lesson, goalOf(stats) ?? lesson.specialty);
      stats = applyTraining(stats, taught.gains, taught.growth);
    }
  }
  return { stats, lastGrownDay: through };
}

/**
 * Genin as of today: every day that has ended since they last grew is trained. Someone new
 * starts growing from today. Returns the same object when nothing changed.
 */
export function peopleGrown(state: GameState, ctx: GameContext): People {
  const through = state.time.day - 1;
  const progress: Record<string, PersonProgress> = { ...state.people.progress };
  let changed = false;
  for (const person of everyone(state, ctx)) {
    if (!growsOnTheirOwn(person)) continue;
    const entry = progress[person.id];
    if (entry && entry.lastGrownDay >= through) continue;
    progress[person.id] = entry
      ? caughtUp(state, ctx, person, entry)
      : { stats: person.stats, lastGrownDay: through };
    changed = true;
  }
  return changed ? { ...state.people, progress } : state.people;
}

/** A person grows from a session with you (a spar, later training together). */
export function trainPerson(
  state: GameState,
  ctx: GameContext,
  person: PersonDef,
  gains: StatDelta,
): People {
  return teachPerson(state, ctx, person, { gains });
}

/**
 * A genin practises alongside you in a session (`trainWith`): its gains are theirs too, worth
 * `GOAL_SESSION_BONUS` of them in the stat their goal drill works on, so you help most there.
 */
export function trainAlongside(
  state: GameState,
  ctx: GameContext,
  person: PersonDef,
  stat: StatId,
): People {
  const share = shortfallToday(state, ctx, person)?.stat === stat ? GOAL_SESSION_BONUS : 1;
  const gains: StatDelta = Object.fromEntries(
    Object.entries(sessionGains(stat)).map(([id, v]) => [id, v * share]),
  );
  return trainPerson(state, ctx, person, gains);
}

/** What someone learns from: the gains, and who they learned each from (the teacher rule). */
export interface PersonLesson {
  readonly gains: StatDelta;
  readonly teachers?: StatDelta | undefined;
}

/** A person grows from a lesson, such as a fight beside you, at once (not on catch-up). */
export function teachPerson(
  state: GameState,
  ctx: GameContext,
  person: PersonDef,
  lesson: PersonLesson,
): People {
  const entry = state.people.progress[person.id];
  const growth = growthOf(person, ctx);
  const taught = lesson.teachers ? { ...growth, teachers: lesson.teachers } : growth;
  const stats = applyTraining(personStats(person, state), lesson.gains, taught);
  const lastGrownDay = entry?.lastGrownDay ?? state.time.day - 1;
  return {
    ...state.people,
    progress: { ...state.people.progress, [person.id]: { stats, lastGrownDay } },
  };
}
