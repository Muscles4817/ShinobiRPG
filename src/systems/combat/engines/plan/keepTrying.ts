import type { RangeBand } from '../../contract';
import { RANGE_BANDS, stepIn, stepTowards } from '../../rules/range';
import { attacksFrom, isEntry } from './attacking';
import { attackWorthAt, cardWorthAt } from './fighterModel';
import { findCard, isOffence, playable, type Card } from './cards';
import { goalFrom, goalOf } from './goal';
import { isOpen } from './finishers';
import type { KeepTrying, LostSteps } from './keepTryingShape';
import type { PlanFighter } from './state';

/**
 * How hard a fighter keeps trying to get where they fight (`keepAt`): while the step there is at
 * least an even chance (the suggestion), every exchange, or only when the way is clear (every
 * foe facing them dazed or held). The bench (`keepTryingBench.test.ts`) keeps each the best in
 * some matchup: a brawler with nothing else to do keeps trying, a caster a fast blade punishes
 * for stepping does better standing, an illusionist who dazes first goes when the way is clear.
 * Keeping on by the suggestion is never forever: a fighter who has lost step after step where
 * they stand (a kiter faster than them, the far gap) gives up and fights from there until the
 * fight moves them (`givenUp`). Their own choice of "every exchange" is kept to.
 */

type Planned = PlanFighter;

/** A fallback is worth fighting from when its best attack is at least this share of home's. */
const FALLBACK_SHARE = 0.6;

/**
 * Whether their plan fights from this distance nearly as well as from where they make for: an
 * attack slotted there that attacks from it (`attacksFrom`) is worth `FALLBACK_SHARE` of their
 * best at home (`fighterModel.ts`). A kunai thrown for want of better is worth nothing there.
 */
function fightsFrom(fighter: Planned, band: RangeBand, home = goalOf(fighter).band): boolean {
  if (band === home) return false;
  const needed = attackWorthAt(fighter, home) * FALLBACK_SHARE;
  return fighter.loadout[band].some((slot) => {
    const card = findCard(fighter, slot.card);
    if (card === null || !isOffence(card) || !attacksFrom(fighter, card, band)) return false;
    return cardWorthAt(fighter, slot.card, band) >= needed;
  });
}

/** A distance other than where they fight from which some slot of theirs attacks nearly as well. */
function fallbackBand(fighter: Planned): RangeBand | null {
  return RANGE_BANDS.find((band) => fightsFrom(fighter, band)) ?? null;
}

/** The suggested way to keep trying, and why. */
export function suggestedKeepTrying(fighter: Planned): {
  readonly way: KeepTrying;
  readonly why: string;
} {
  // Bodies called to fight (summons, puppets) fight best with their caller further back.
  if ((fighter.calls?.length ?? 0) > 0) {
    return { way: 'always', why: 'What you call fights best with you further back' };
  }
  if (fallbackBand(fighter)) {
    return { way: 'odds', why: 'Your plan attacks nearly as well from where you are' };
  }
  return { way: 'always', why: 'Nothing in your plan attacks as well from anywhere else' };
}

/** The way this fighter keeps trying: their own choice, else the suggestion. */
export function keepTryingOf(fighter: Planned & Pick<PlanFighter, 'keepTrying'>): KeepTrying {
  return fighter.keepTrying ?? suggestedKeepTrying(fighter).way;
}

/** Where the attempt stands: the exchange now, and the foes facing them. */
export interface Attempt {
  readonly exchange: number;
  readonly foes: readonly PlanFighter[];
  /** The chance the step towards where they fight would be made now, when known. */
  readonly odds?: number;
  /** Where they stand. */
  readonly band: RangeBand;
}

/** A step at least this likely is worth taking. */
const FAIR_ODDS = 0.5;

/**
 * Steps lost running before a fighter keeping on by the suggestion gives up on getting there.
 * An even-chance step fails three times running one time in eight, so three lost say the odds
 * are against them, whatever the read of them said.
 */
export const GIVE_UP_AFTER = 3;

/**
 * Whether a turn was a try for where they fight: a step that way, or an entry (a technique that
 * carries them in, `isEntry`) towards a home closer in. Left where they stood, it was lost, a
 * charge stopped by a hold-off as much as a step.
 */
function towardsHome(fighter: PlanFighter, card: Card, band: RangeBand): boolean {
  const goal = goalFrom(fighter, band)?.band;
  if (goal === undefined) return false;
  const inward = stepTowards(band, goal) === stepIn(band);
  if (card.kind === 'step') return card.direction === (inward ? 'in' : 'back');
  return inward && isEntry(fighter, card, band);
}

/** Tries lost somewhere else, or towards somewhere they no longer make for (a re-plan, a draft). */
function staleFor(lost: LostSteps, goal: RangeBand, band: RangeBand): boolean {
  return lost.at !== band || lost.goal !== goal;
}

/**
 * The tries lost after a turn: one more when a try for where they fight left them where they
 * stood, none once the fight has moved them (the situation is a new one), else as they were.
 */
function lostStepsAfter(
  fighter: PlanFighter,
  card: Card,
  turn: { readonly band: RangeBand; readonly moved: boolean },
): LostSteps | null {
  if (turn.moved) return null;
  const goal = goalOf(fighter).band;
  const was = fighter.lostSteps;
  const lost = was && !staleFor(was, goal, turn.band) ? was : null;
  if (!towardsHome(fighter, card, turn.band)) return lost;
  return { count: (lost?.count ?? 0) + 1, at: turn.band, goal };
}

/** The fighter after a turn, with the steps they have lost running (`lostStepsAfter`). */
export function noteLostSteps(
  fighter: PlanFighter,
  card: Card,
  turn: { readonly band: RangeBand; readonly moved: boolean },
): PlanFighter {
  const lost = lostStepsAfter(fighter, card, turn);
  const { lostSteps: _was, ...rest } = fighter;
  return lost === null ? rest : { ...rest, lostSteps: lost };
}

/**
 * Given up on getting where they fight, here: they kept on by the suggestion (never by their own
 * choice), have lost `GIVE_UP_AFTER` tries running where they still stand, towards where they
 * still make for, and their plan fights from here nearly as well (`fightsFrom`). They fight from
 * here until the fight moves them. A closer whose plan only throws kunai from here has nothing to
 * give up for: it keeps on.
 */
export function givenUp(fighter: PlanFighter, band: RangeBand): boolean {
  const lost = fighter.lostSteps;
  if (fighter.keepTrying !== undefined || lost === undefined) return false;
  const goal = goalOf(fighter).band;
  if (staleFor(lost, goal, band) || lost.count < GIVE_UP_AFTER) return false;
  return fightsFrom(fighter, band, goal);
}

/**
 * Whether this fighter charges no more from here: given up on getting where they make for
 * (`givenUp`), unless it is the player's own plan (`ownPlan`), which stays theirs. Asked once a
 * decision and handed to `stillPlayed` for each card weighed.
 */
export function chargesStopped(fighter: PlanFighter, band: RangeBand): boolean {
  return !fighter.ownPlan && givenUp(fighter, band);
}

/**
 * Whether a card is still played from here: anything but a charge (an entry towards where they
 * make for, `towardsHome`) once they have given up on getting there from here. A charge stopped is
 * a try lost as a step is, so giving up on the steps and charging on would keep them losing tries.
 * The player's own plan stays theirs (`ownPlan`): a charge they slotted is played as they slotted it.
 */
export function stillPlayed(
  fighter: PlanFighter,
  card: Card,
  band: RangeBand,
  stopped = chargesStopped(fighter, band),
): boolean {
  return !stopped || !towardsHome(fighter, card, band);
}

/** Whether a card can be played, and is still played from here (`stillPlayed`). */
export function playableFrom(
  fighter: PlanFighter,
  card: Card,
  band: RangeBand,
  stopped = chargesStopped(fighter, band),
): boolean {
  return playable(fighter, card) && stillPlayed(fighter, card, band, stopped);
}

/** Whether to try for where they fight this exchange, by how hard they keep trying. */
export function triesNow(fighter: PlanFighter, at: Attempt | undefined): boolean {
  if (!at) return true;
  if (givenUp(fighter, at.band)) return false;
  switch (keepTryingOf(fighter)) {
    case 'always':
      return true;
    case 'clear':
      return at.foes.length > 0 && at.foes.every(isOpen);
    case 'odds':
      return at.odds === undefined || at.odds >= FAIR_ODDS;
  }
}
