import type { RangeBand } from '../../contract';
import { RANGE_BANDS } from '../../rules/range';
import { attacksFrom } from './attacking';
import { attackWorthAt } from './fighterModel';
import { findCard, isOffence, type Card } from './cards';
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

/** A distance other than where they fight from which some slot of theirs attacks nearly as well. */
function fallbackBand(fighter: Planned): RangeBand | null {
  const home = fighter.keepAt;
  if (home === undefined) return null;
  const others = RANGE_BANDS.filter((b) => b !== home);
  const worth = attackWorthAt(fighter, home) * FALLBACK_SHARE;
  return (
    others.find(
      (band) =>
        attackWorthAt(fighter, band) >= worth &&
        fighter.loadout[band].some((slot) => {
          const card = findCard(fighter, slot.card);
          return card !== null && isOffence(card) && attacksFrom(fighter, card, band);
        }),
    ) ?? null
  );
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
  /** Where they stand, when known. */
  readonly band?: RangeBand;
}

/** A step at least this likely is worth taking. */
const FAIR_ODDS = 0.5;

/**
 * Steps lost running before a fighter keeping on by the suggestion gives up on getting there.
 * An even-chance step fails three times running one time in eight, so three lost say the odds
 * are against them, whatever the read of them said.
 */
export const GIVE_UP_AFTER = 3;

/** Whether a step was towards where they fight. */
function towardsHome(fighter: PlanFighter, card: Card, band: RangeBand): boolean {
  const goal = fighter.keepAt;
  if (card.kind !== 'step' || goal === undefined || goal === band) return false;
  const closer = RANGE_BANDS.indexOf(goal) < RANGE_BANDS.indexOf(band);
  return card.direction === (closer ? 'in' : 'back');
}

/**
 * The steps lost after a turn: one more when a step towards where they fight left them where
 * they stood, none once the fight has moved them (the situation is a new one), else as they were.
 */
function lostStepsAfter(
  fighter: PlanFighter,
  card: Card,
  turn: { readonly band: RangeBand; readonly moved: boolean },
): LostSteps | null {
  const lost = fighter.lostSteps ?? null;
  const stale = lost !== null && lost.at !== turn.band;
  const towards = towardsHome(fighter, card, turn.band);
  if (turn.moved || (stale && !towards)) return null;
  if (!towards) return lost;
  return { count: (stale || lost === null ? 0 : lost.count) + 1, at: turn.band };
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
 * choice) and have lost `GIVE_UP_AFTER` steps running where they still stand, and their kit has
 * an attack worth something here (`fighterModel.ts`). They fight from here until the fight moves
 * them. A kit with nothing to do here (a brawler at range) has nothing to give up for: it keeps on.
 */
export function givenUp(fighter: PlanFighter, band: RangeBand): boolean {
  const lost = fighter.lostSteps;
  if (fighter.keepTrying !== undefined || lost === undefined) return false;
  if (lost.at !== band || lost.count < GIVE_UP_AFTER) return false;
  return attackWorthAt(fighter, band) > 0;
}

/** Whether to try for where they fight this exchange, by how hard they keep trying. */
export function triesNow(fighter: PlanFighter, at: Attempt | undefined): boolean {
  if (!at) return true;
  if (at.band !== undefined && givenUp(fighter, at.band)) return false;
  switch (keepTryingOf(fighter)) {
    case 'always':
      return true;
    case 'clear':
      return at.foes.length > 0 && at.foes.every(isOpen);
    case 'odds':
      return at.odds === undefined || at.odds >= FAIR_ODDS;
  }
}
