import { betweenRounds, type Readied } from './rethink';
import { substitutionsReady } from './footwork';
import { rethoughtLog } from './decisionLog';
import { closingLine } from './falls';
import { foeMarkFor } from './foeTeam';
import { asRound } from './intent';
import { adaptLines } from './learned';
import { foesRestanced } from './restance';
import { playerOf, type PlanFighter, type PlanState } from './state';
import { healthNow } from './roundOpened';
import { roundReads } from './roundReads';
import { quietAfter } from './tiring';
import { draftedForRound } from './whoPlans';
import { dividerTold } from './staging';
import { toldOn } from './toldPools';

/**
 * The end of a round: a fight no one is winning ends in a stalemate (`tiring.ts`); otherwise
 * foes look at their team again (`restance.ts`) and rethink their defences (`rethink.ts`), saying
 * so when they change one (`learned.ts`), and it is back to the card table.
 */

/** Exchanges per round; the cards can be changed between rounds. */
export { ROUND_EXCHANGES } from './keepTryingShape';
import { ROUND_EXCHANGES } from './keepTryingShape';

const nextRound = (watching: boolean) =>
  watching ? [dividerTold('— The next round begins —')] : [];

/** A thinking fighter's look at what it keeps ready, from the fight as a round opens (`between.ts`). */
export type LookAtReadiness = (opening: PlanState, self: PlanFighter) => Readied;

/** When the round is over, back to the card table. */
export function endOfRound(ended: PlanState, look?: LookAtReadiness): PlanState {
  if (ended.result || ended.exchange < ROUND_EXCHANGES) return ended;
  // A fight no one is winning ends in a stalemate (`tiring.ts`).
  const next = { ...ended, ...quietAfter(ended) };
  if (next.result)
    return { ...next, story: toldOn(next.story, closingLine(asRound(next), next.result)) };
  const watching = next.watching ?? false;
  const restanced = foesRestanced(next.fighters);
  // A fighter who thinks ahead plays its defences and hold-offs out from the new round's start, nothing yet
  // announced (only in the real fight: a look's own round ends reckon as anyone does).
  const opening = {
    ...next,
    bout: next.bout + 1,
    exchange: 0,
    intents: {},
    fighters: substitutionsReady(restanced),
  };
  const { fighters, changes } = betweenRounds(restanced, next.reads, {
    bothSides: watching,
    look: look && ((self) => look(opening, self)),
  });
  // At plan-then-edit or orders, the mind drafts the new round around your slots (`whoPlans.ts`).
  return draftedForRound({
    ...rethoughtLog(next, changes),
    phase: watching ? 'fight' : 'loadout',
    bout: next.bout + 1,
    exchange: 0,
    fighters,
    ...foeMarkFor(next.fighters),
    // Between rounds the plan screen says what to do; the story only marks the new round.
    // A foe that changes the defence it keeps says so (`learned.ts`), while you are up to see it.
    healthAtRound: healthNow(fighters),
    // What the player's fighter made of the round (`roundReads.ts`).
    story: toldOn(
      next.story,
      ...adaptLines(restanced, fighters, playerOf(next)),
      ...roundReads(next),
      ...nextRound(watching),
    ),
  });
}
