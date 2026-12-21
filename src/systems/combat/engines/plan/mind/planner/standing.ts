import { MAX_HEALTH } from '@/systems/vitals';

import { alive } from '../../../../rules/body';
import { maxBreath } from '../../../../rules/breath';
import { isOpen } from '../../finishers';
import type { PlanFighter, PlanState } from '../../state';

/**
 * Where a side stands beyond the race (`docs/design/combat-ai-plan.md` Part 2b, the resources
 * and state contests): what it has left to fight with, and what state its bodies are in. The look
 * ahead is short, so the race alone can't see why chakra kept, a body called or a foe left dazed
 * is worth anything: each is worth what it lets a side do after the look ends. All in health, the
 * race's currency, and all reckoned the same for every fighter and both sides.
 */

/** A full tank of chakra kept: the techniques it still pays for. */
const CHAKRA_WORTH = 20;
/** A full pool of breath kept: the body moves it still pays for (it comes back by itself). */
const BREATH_WORTH = 10;
/** A body standing, a human's size or more: another fighter's turns to come. */
const STANDING_WORTH = 30;
/** A body open (dazed or held): a turn lost and a finisher's target. */
const OPEN_WORTH = 15;
/** A body sealed: its chakra shut away. */
const SEALED_WORTH = 10;
/** A body gathering: open to anything until its next turn. */
const GATHERING_WORTH = 5;

const share = (n: number, of: number) => (of > 0 ? Math.min(1, Math.max(0, n / of)) : 0);

/** What one standing body is worth to its side. */
function bodyWorth(f: PlanFighter): number {
  if (!alive(f)) return 0;
  const top = maxBreath(f.attributes);
  const size = Math.min(1, f.maxHealth / MAX_HEALTH);
  const pools =
    CHAKRA_WORTH * share(f.chakra, f.maxChakra) + BREATH_WORTH * share(f.breath ?? top, top);
  const harmed =
    (isOpen(f) ? OPEN_WORTH : 0) +
    (f.sealed > 0 ? SEALED_WORTH : 0) +
    (f.gathering ? GATHERING_WORTH : 0);
  return STANDING_WORTH * size + pools - harmed;
}

/** Shadow clones are their maker's chakra, not bodies of their own (`rules/shadowClones.ts`). */
function sideWorth(state: PlanState, enemy: boolean): number {
  return state.fighters
    .filter((f) => (f.side === 'enemy') === enemy && f.shadowOf === undefined)
    .reduce((sum, f) => sum + bodyWorth(f), 0);
}

/** What one side's standing gained from `start` to `end`, in health. */
export function standingGained(start: PlanState, end: PlanState, enemy: boolean): number {
  return sideWorth(end, enemy) - sideWorth(start, enemy);
}
