import type { CombatTechnique, RangeBand } from '../../contract';
import { homeOfFighter } from './fighterModel';
import { effectsOf } from '../../rules/verbs';
import type { PlanFighter } from './state';

/**
 * Where a fighter makes for: one answer, read by the footwork before their slots (`makingFor`),
 * by how hard they keep trying and the steps they have lost (`keepTrying.ts`), by the step home
 * they improvise with nothing slotted (`improvise`) and by the planner's objective. It is the
 * distance their plan sets (`keepAt`, `set`), else the home their model reads (`fighterModel.ts`).
 * Only a set goal is made for before the slots; the model's home is stepped to only for want of
 * anything slotted, and steps lost towards either count the same, so a fighter who has given up
 * on getting home fights from where they stand whichever it was.
 */
export interface Goal {
  readonly band: RangeBand;
  /** Set by their plan (`keepAt`), not read from their kit. */
  readonly set: boolean;
}

/** Where this fighter makes for, wherever they stand. */
export function goalOf(fighter: PlanFighter): Goal {
  return fighter.keepAt === undefined
    ? { band: homeOfFighter(fighter), set: false }
    : { band: fighter.keepAt, set: true };
}

/** Where this fighter makes for from here: null when they are there. */
export function goalFrom(fighter: PlanFighter, band: RangeBand): Goal | null {
  const goal = goalOf(fighter);
  return goal.band === band ? null : goal;
}

/**
 * Where a move technique takes this fighter, or null when it isn't one: where it names, else
 * where they make for (`goalOf`: the distance their plan keeps, else the model's home), so a
 * flicker lands where the fighter makes for.
 */
export function landsAt(fighter: PlanFighter, t: CombatTechnique): RangeBand | null {
  const [move] = effectsOf(t, 'move');
  if (!move) return null;
  return move.to ?? goalOf(fighter).band;
}
