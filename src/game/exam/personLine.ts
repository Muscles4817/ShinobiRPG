import type { PersonDef } from '@/content';
import type { CombatSwarm } from '@/systems/combat';
import type { Stats } from '@/systems/stats';

import type { GameContext } from '../context';
import { personHive } from '../hives/hive';
import type { ReadinessLine } from './fighterTypes';

/**
 * What readiness reads of a person from a given stat line: the line, and the hive their clan
 * gives them, graded on the stat scale. It takes the stats rather than reading them from the
 * save, so a genin's growth can read their readiness day by day as they train
 * (`people/goal.ts`) without the readiness modules reading growth back.
 */

/** What a strain grade (1 for E to 5 for A) is worth on the stat scale: about the grade's middle. */
const GRADE_VALUE: readonly number[] = [4, 10, 16, 24, 34];

/** A hive as a fighter: its strain's fighting qualities, by how full it is. */
export function hiveValue(swarm: CombatSwarm): number {
  const { speed, bite, toughness, brood } = swarm.strain.qualities;
  const grade = (speed + bite + toughness + brood) / 4;
  const low = Math.floor(grade);
  const at = (g: number) => GRADE_VALUE[Math.min(GRADE_VALUE.length, Math.max(1, g)) - 1] ?? 0;
  const value = at(low) + (at(low + 1) - at(low)) * (grade - low);
  const full = swarm.cap > 0 ? Math.min(1, swarm.count / swarm.cap) : 0;
  return value * full;
}

/** A person's readiness line from these stats: the stats, and their clan's hive if any. */
export function personLineFrom(person: PersonDef, stats: Stats, ctx: GameContext): ReadinessLine {
  const clan = person.clanId ? ctx.content.clans.get(person.clanId) : undefined;
  const { swarm } = personHive(stats, clan, ctx);
  return { ...stats, ...(swarm ? { hive: hiveValue(swarm) } : {}) };
}
