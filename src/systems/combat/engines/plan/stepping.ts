import type { RangeBand } from '../../contract';
import { canAttackFrom } from '../../rules/kit';
import { RANGE_BANDS } from '../../rules/range';
import { hasVerb } from '../../rules/verbs';
import { isEntry } from './attacking';
import { fitsBand, isFootwork, playable, strikeCard, type Card } from './cards';
import { attackWorthAt, STEP_WORTH } from './fighterModel';
import { goalFrom, landsAt } from './goal';
import { givenUp } from './keepTrying';
import type { PlanFighter } from './state';

/**
 * Footwork without a slot. A fighter makes for the distance they fight at (`keepAt`) by a move
 * technique that lands there, else a step the foe contests; with nowhere set, they step home
 * only when nothing slotted does anything where they stand and a clearly stronger attack waits
 * there, and otherwise fall back on a plain blow. A step always costs the turn. Where home is
 * and what an attack is worth there are the fighter's model's (`fighterModel.ts`).
 */

function stepTowards(band: RangeBand, goal: RangeBand): Card {
  const further = RANGE_BANDS.indexOf(goal) > RANGE_BANDS.indexOf(band);
  return { kind: 'step', direction: further ? 'back' : 'in' };
}

/** What takes this fighter towards a distance: a move technique that lands there, or a step. */
export function footworkTowards(fighter: PlanFighter, band: RangeBand, goal: RangeBand): Card {
  const flicker = fighter.techniques.find((technique) => {
    const card: Card = { kind: 'jutsu', technique };
    return isFootwork(card) && landsAt(fighter, technique) === goal && playable(fighter, card);
  });
  return flicker ? { kind: 'jutsu', technique: flicker } : stepTowards(band, goal);
}

/**
 * What a fighter making for another distance plays before the footwork: a preparation (an
 * empower, clones) while none holds, or an entry that takes them where they are going.
 */
export function readiesTheCharge(fighter: PlanFighter, card: Card, band: RangeBand): boolean {
  const goal = goalFrom(fighter, band);
  if (goal === null || !goal.set || card.kind !== 'jutsu') return false;
  const prepares = hasVerb(card.technique, 'empower') || hasVerb(card.technique, 'clone');
  const lands = landsAt(fighter, card.technique) === goal.band;
  return prepares || (isEntry(fighter, card, band) && lands);
}

/**
 * The footwork a fighter plays before their slots: towards where they fight, if elsewhere, and
 * not after giving up on getting there from here (`givenUp`), by their plan or their instinct.
 */
export function makingFor(fighter: PlanFighter, band: RangeBand): Card | null {
  const goal = goalFrom(fighter, band);
  if (!goal?.set || givenUp(fighter, band)) return null;
  return footworkTowards(fighter, band, goal.band);
}

/**
 * With nothing slotted to play: home, when the kit can't attack from here or a clearly
 * stronger attack waits there; else a plain blow up close or a kunai from further off.
 */
export function improvise(self: PlanFighter, band: RangeBand): Card {
  const goal = goalFrom(self, band);
  if (goal) {
    const reaches = canAttackFrom(self, band);
    const better = attackWorthAt(self, goal.band) > attackWorthAt(self, band) * STEP_WORTH;
    // Given up on getting there from here (`keepTrying.ts`), they fight where they stand.
    if ((!reaches || better) && !givenUp(self, band)) return footworkTowards(self, band, goal.band);
  }
  const strike = strikeCard(self);
  // A long weapon in hand is the fighter's own; at mid it beats a kunai.
  return fitsBand(strike, band, self) ? strike : { kind: 'throw' };
}
