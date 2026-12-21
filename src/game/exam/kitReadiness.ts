import type { PersonDef } from '@/content';
import { oldEnoughToFight } from '@/systems/companions';
import { answers } from '@/systems/contracts';
import { fightingPower } from '@/systems/stats';

import { stageOfLife } from '../companions/body';
import { yourCompanion } from '../companions/care';
import type { GameContext } from '../context';
import { swarmOf, yourHive } from '../hives/hive';
import { heldContract } from '../contracts/summons';
import { personStats } from '../people/progress';
import { naturalLimits } from '../profile';
import type { GameState } from '../state';
import type { ReadinessLine } from './fighterTypes';
import { hiveValue, personLineFrom } from './personLine';
import {
  readinessShortfall,
  readinessStandard,
  type Shortfall,
  type ShortfallReading,
} from './readiness';

/**
 * What a fighter brings besides their own stats, read for readiness on the same scale
 * (`fighterTypes.ts`): a companion's fighting level (none while it is too young to fight), a
 * hive's strain graded by its qualities and how full it is, and the strongest summon that
 * answers at the standing you have with your contract. Nothing here is a cause for a sensei
 * to set work; it is what lets a beast partner, a hive user or a summoner be judged as one.
 */

function companionValue(state: GameState, ctx: GameContext): number {
  const yours = yourCompanion(state, ctx);
  if (!yours || !oldEnoughToFight(stageOfLife(yours.companion, yours.kind))) return 0;
  return fightingPower(yours.companion.stats);
}

function summonsValue(state: GameState, ctx: GameContext): number {
  const held = heldContract(state, ctx);
  if (!held) return 0;
  const answering = held.def.summons.filter((s) => answers(held.contract, s.standing));
  return Math.max(0, ...answering.map((s) => fightingPower(s.stats)));
}

/** What readiness reads of you: your stats, and the partner, hive and summons you bring. */
export function readinessLine(state: GameState, ctx: GameContext): ReadinessLine {
  const hive = yourHive(state, ctx);
  return {
    ...state.character.stats,
    companion: companionValue(state, ctx),
    hive: hive ? hiveValue(swarmOf(hive.strain, hive.hive.count, hive.cap)) : 0,
    summons: summonsValue(state, ctx),
  };
}

/** What readiness reads of someone else today: their stats, and the hive their clan gives them. */
export function personReadinessLine(
  person: PersonDef,
  state: GameState,
  ctx: GameContext,
): ReadinessLine {
  return personLineFrom(person, personStats(person, state), ctx);
}

/**
 * What you still lack by your sensei's standard, read against your natural limits as your
 * assignment is (`sensei/coaching.ts`): the one answer the nomination, the other roads to the
 * rank and the work your sensei sets all read, so you are judged as a kind you can become.
 */
export function yourShortfall(
  state: GameState,
  ctx: GameContext,
  choose?: ShortfallReading['choose'],
): Shortfall | null {
  const limits = naturalLimits(state.character, ctx);
  const standard = readinessStandard(state, ctx);
  return readinessShortfall(readinessLine(state, ctx), standard, { limits, choose });
}
