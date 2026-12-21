import type { ReadinessStandard } from '@/content';
import { limitRead, STAT_IDS, STAT_READING, type Limits, type StatId } from '@/systems/stats';

import type { GameContext } from '../context';
import { findPerson } from '../people/cast';
import { waysOf } from '../sensei/generate';
import type { GameState } from '../state';
import {
  fighterTypeOf,
  gradeFloor,
  statForNeed,
  unmetNeeds,
  type ReadinessLine,
} from './fighterTypes';

/**
 * When a sensei calls a genin ready for chūnin, by their standard. Readiness reads skills and
 * what a fighter needs, never a sharp mind or a fast body for its own sake. A rounded sensei
 * wants one skill at chūnin level and breadth across the rest; a specialist wants every need of
 * the kind of fighter the genin fits best (`fighterTypes.ts`) at chūnin level, judging them by
 * the kind their stats (and the partner, hive or summons they bring: `kitReadiness.ts`) suit
 * rather than one they picked, among the kinds their limits let them become. What is missing is
 * one answer, `readinessShortfall`: the words, and the stat that training should go to (yours by
 * your assignment, a genin's by their goal drill).
 */

/** Chūnin level: the ordinary chūnin's grade in their art. */
const CHUNIN_FLOOR = gradeFloor('C');
/** A rounded genin's breadth: this many skills at D or better… */
export const ROUNDED_BREADTH = 4;
const BREADTH_FLOOR = gradeFloor('D');
/** Who has no sensei to judge them (or one with no ways) is judged as a specialist would. */
const DEFAULT_STANDARD: ReadinessStandard = 'specialist';

const SKILLS: readonly StatId[] = STAT_IDS.filter((id) => STAT_READING[id] === 'skill');

/**
 * What stands between a genin and being called ready: the words a sensei says, and the stat
 * to work towards it. The exam's blockers, a genin's goal drill and your assignment all read
 * this one answer, so what is said is what is worked.
 */
export interface Shortfall {
  /** "chakra control at chūnin level (C), as a sealer" */
  readonly text: string;
  /**
   * The stat to work, or null when no training would help: what is missing is a partner, a
   * hive or a summons, which grow by their own care.
   */
  readonly stat: StatId | null;
}

/**
 * Whether a stat can grow to `floor` in good time: at `floor` it would still be clear of its
 * limit (`limitRead`), not crawling the last of the way where growth eases.
 */
const reaching =
  (limits: Limits | undefined, floor: number) =>
  (stat: StatId): boolean =>
    limits === undefined || limitRead(floor, limits[stat]) === 'open';

/** How a trainee's shortfall is read: how far they can grow, and who picks the work. */
export interface ShortfallReading {
  /** Their limits; without them every stat is taken to reach. */
  readonly limits?: Limits | undefined;
  /**
   * Which of the skills that would close a rounded gap to set: a rounded sensei's lens
   * (`sensei/read.ts`). Null, or left out, takes the nearest.
   */
  readonly choose?: ((candidates: readonly StatId[]) => StatId | null) | undefined;
}

/** Of these, the stat nearest the grade: the highest. */
function nearest(stats: ReadinessLine, pool: readonly StatId[]): StatId | null {
  const [first, ...rest] = pool;
  if (!first) return null;
  return rest.reduce((best, id) => (stats[id] > stats[best] ? id : best), first);
}

/** The first of these lists with anything in it: the most fitting candidates there are. */
function firstFilled(...pools: readonly (readonly StatId[])[]): readonly StatId[] {
  return pools.find((pool) => pool.length > 0) ?? [];
}

/**
 * The skill to work towards `floor`: among the skills short of it (those already at `from` or
 * better first, then those the trainee's limits let reach it), the lens's pick or the nearest.
 */
function rounding(
  stats: ReadinessLine,
  { floor, from }: { readonly floor: number; readonly from: number },
  reading: ShortfallReading,
): StatId | null {
  const short = SKILLS.filter((id) => stats[id] < floor);
  const reachable = short.filter(reaching(reading.limits, floor));
  const pool = firstFilled(
    reachable.filter((id) => stats[id] >= from),
    reachable,
    short,
  );
  return reading.choose?.(pool) ?? nearest(stats, pool);
}

function roundedShortfall(stats: ReadinessLine, reading: ShortfallReading): Shortfall | null {
  if (!SKILLS.some((id) => stats[id] >= CHUNIN_FLOOR)) {
    const stat = rounding(stats, { floor: CHUNIN_FLOOR, from: BREADTH_FLOOR }, reading);
    return { text: 'a skill at chūnin level (C)', stat };
  }
  const broad = SKILLS.filter((id) => stats[id] >= BREADTH_FLOOR).length;
  if (broad >= ROUNDED_BREADTH) return null;
  const stat = rounding(stats, { floor: BREADTH_FLOOR, from: 0 }, reading);
  return { text: `${ROUNDED_BREADTH} skills at D or better`, stat };
}

/**
 * A specialist names the need furthest off, and sets work on the furthest-off need that
 * training can reach (the art itself included), by a way the fighter's limits allow.
 */
function specialistShortfall(stats: ReadinessLine, limits?: Limits): Shortfall | null {
  // A stat already at the grade is within reach, whatever its limit.
  const reachable = reaching(limits, CHUNIN_FLOOR);
  const reach = (stat: StatId) => stats[stat] >= CHUNIN_FLOOR || reachable(stat);
  const type = fighterTypeOf(stats, limits && reach);
  const unmet = unmetNeeds(stats, type, CHUNIN_FLOOR);
  const [furthest] = unmet;
  if (!furthest) return null;
  const stat = unmet.map((need) => statForNeed(stats, need, reach)).find((id) => id !== null);
  return { text: `${furthest.what} at chūnin level (C), as ${type.name}`, stat: stat ?? null };
}

/** What a sensei of this standard would say is missing, or null when they'd call them ready. */
export function readinessShortfall(
  stats: ReadinessLine,
  standard: ReadinessStandard = DEFAULT_STANDARD,
  reading: ShortfallReading = {},
): Shortfall | null {
  return standard === 'rounded'
    ? roundedShortfall(stats, reading)
    : specialistShortfall(stats, reading.limits);
}

/** The standard your sensei holds you (and anyone sitting with you) to. */
export function readinessStandard(state: GameState, ctx: GameContext): ReadinessStandard {
  const id = state.people.team?.senseiId;
  const sensei = id ? findPerson(state, ctx, id) : undefined;
  const ways = sensei ? waysOf(sensei) : null;
  return ways?.gatekeeping.readiness ?? DEFAULT_STANDARD;
}
