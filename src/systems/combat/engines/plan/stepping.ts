import type { RangeBand } from '../../contract';
import { canAttackFrom } from '../../rules/kit';
import { RANGE_BANDS } from '../../rules/range';
import { hasVerb } from '../../rules/verbs';
import { isEntry } from './attacking';
import { fitsBand, isFootwork, playable, strikeCard, type Card } from './cards';
import { attackWorthAt, homeOfFighter, STEP_WORTH } from './fighterModel';
import { moveDestination } from './footwork';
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
    return (
      isFootwork(card) && moveDestination(fighter, technique) === goal && playable(fighter, card)
    );
  });
  return flicker ? { kind: 'jutsu', technique: flicker } : stepTowards(band, goal);
}

/**
 * What a fighter making for another distance plays before the footwork: a preparation (an
 * empower, clones) while none holds, or an entry that takes them where they are going.
 */
export function readiesTheCharge(fighter: PlanFighter, card: Card, band: RangeBand): boolean {
  const goal = fighter.keepAt;
  if (goal === undefined || goal === band || card.kind !== 'jutsu') return false;
  const prepares = hasVerb(card.technique, 'empower') || hasVerb(card.technique, 'clone');
  const lands = moveDestination(fighter, card.technique) === goal;
  return prepares || (isEntry(fighter, card, band) && lands);
}

/** The footwork a fighter plays before their slots: towards where they fight, if elsewhere. */
export function makingFor(fighter: PlanFighter, band: RangeBand): Card | null {
  const goal = fighter.keepAt;
  return goal === undefined || goal === band ? null : footworkTowards(fighter, band, goal);
}

/** Where this fighter is strongest: their model's home (`fighterModel.ts`). */
export function strongestBand(fighter: PlanFighter): RangeBand {
  return homeOfFighter(fighter);
}

/**
 * With nothing slotted to play: home, when the kit can't attack from here or a clearly
 * stronger attack waits there; else a plain blow up close or a kunai from further off.
 */
export function improvise(self: PlanFighter, band: RangeBand): Card {
  const home = homeOfFighter(self);
  const reaches = canAttackFrom(self, band);
  const better = attackWorthAt(self, home) > attackWorthAt(self, band) * STEP_WORTH;
  // Given up on getting home from here (`keepTrying.ts`), they fight where they stand.
  const goes = band !== home && (!reaches || better) && !givenUp(self, band);
  if (goes) return footworkTowards(self, band, home);
  const strike = strikeCard(self);
  // A long weapon in hand is the fighter's own; at mid it beats a kunai.
  return fitsBand(strike, band, self) ? strike : { kind: 'throw' };
}
