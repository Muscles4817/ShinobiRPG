import { maxBreath } from '../../../../rules/breath';
import { bandOf } from '../../distance';
import { goalOf } from '../../goal';
import type { PlanFighter, PlanState } from '../../state';
import type { Objective } from '../shape';
import { healthLost } from './race';
import { standingGained } from './standing';
import { groundGained } from './ground';
import { knowledgeGained } from './knowledge';
import { threatGained } from './threats';
import { outlookGained } from './outlook';

/**
 * What an outcome is worth to the mind planning (`docs/design/combat-ai-plan.md` Parts 6–7): the
 * race (health dealt to the other side against health taken, a win or a fall weighed heavily),
 * body by body (`race.ts`), and where each side stands beyond it (`standing.ts`: what it has left
 * to fight with and the state its bodies are in), as the objective it holds weighs it. The objective never names a move; it only says what an
 * outcome is worth, and the search finds the moves. Surviving minds their own hurt more;
 * recovering values chakra and breath come back (the experiment that found a dry caster does
 * better to gather, `prototypes/objectives/RESULTS.md`); keeping distance values ending at home;
 * finding values no foe left hidden.
 */

/** A win or a fall, against health (`MAX_HEALTH` a body). */
const ENDED = 150;
/** How much more a surviving mind minds its own hurt. */
const SURVIVING_HURT = 2;
/** A whole pool regained, for a mind recovering: worth this much health. */
const POOL_WORTH = 40;
/** Ending where it fights from, for a mind keeping distance. */
const HOME_WORTH = 15;
/** No foe left hidden, for a mind looking for one. */
const FOUND_WORTH = 25;

const isEnemy = (f: PlanFighter) => f.side === 'enemy';

function pools(f: PlanFighter): number {
  const chakra = f.maxChakra > 0 ? f.chakra / f.maxChakra : 1;
  const top = maxBreath(f.attributes);
  return chakra + (f.breath ?? top) / top;
}

/** What the objective adds for the planner's own state at the end. */
function aimed(objective: Objective | undefined, start: PlanState, end: PlanState, selfId: string) {
  const before = start.fighters.find((f) => f.id === selfId);
  const after = end.fighters.find((f) => f.id === selfId);
  if (!before || !after) return 0;
  switch (objective) {
    case 'recover':
      return (pools(after) - pools(before)) * POOL_WORTH;
    case 'control-distance':
      // Home is where they make for (`goal.ts`).
      return bandOf(end, after) === goalOf(after).band ? HOME_WORTH : 0;
    case 'find':
      return end.fighters.some((f) => isEnemy(f) !== isEnemy(after) && f.hidden && f.health > 0)
        ? 0
        : FOUND_WORTH;
    case 'survive':
    case 'wear-down':
    case 'finish':
    case 'set-up':
    case 'escalate':
    case undefined:
      return 0;
  }
}

/** A fight won is worth `ENDED`, lost its negative; a stalemate or an escape nothing. */
function endedWorth(result: PlanState['result'], enemy: boolean): number {
  if (result === 'victory') return enemy ? -ENDED : ENDED;
  if (result === 'defeat') return enemy ? ENDED : -ENDED;
  return 0;
}

/** An outcome's worth to the fighter planning, from where they stood. */
export function worthOf(
  start: PlanState,
  end: PlanState,
  { selfId, objective }: { selfId: string; objective: Objective | undefined },
): number {
  const self = start.fighters.find((f) => f.id === selfId);
  const enemy = self ? isEnemy(self) : true;
  const dealt = healthLost(start, end, !enemy);
  const taken = healthLost(start, end, enemy);
  const ended = endedWorth(end.result, enemy);
  const hurt = objective === 'survive' ? SURVIVING_HURT : 1;
  // What each side has left to fight with, and the state its bodies are in (`standing.ts`).
  const standing = standingGained(start, end, enemy) - standingGained(start, end, !enemy);
  // Where each side stands to hit (`ground.ts`) and what it can see and has shown (`knowledge.ts`).
  const ground = groundGained(start, end, enemy) - groundGained(start, end, !enemy);
  const known = knowledgeGained(start, end, enemy) - knowledgeGained(start, end, !enemy);
  // Who has whom one blow from falling (`threats.ts`).
  const threats = threatGained(start, end, enemy) - threatGained(start, end, !enemy);
  // How the race would end from where the look stopped (`outlook.ts`). Already a difference.
  const outlook = outlookGained(start, end, enemy);
  const contests = standing + ground + known + threats + outlook;
  return dealt - hurt * taken + ended + contests + aimed(objective, start, end, selfId);
}
