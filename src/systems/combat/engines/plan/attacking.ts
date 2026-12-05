import type { RangeBand } from '../../contract';
import { canAttackFrom, namesReach } from '../../rules/kit';
import { RANGE_BANDS } from '../../rules/range';
import { isHarmful } from '../../rules/verbs';
import type { Card } from './cards';
import { moveDestination } from './footwork';
import type { PlanFighter } from './state';

/**
 * Whether a card attacks from a distance in this fighter's kit. Kept apart from footwork
 * (`stepping.ts`), which reads the fighter's model (`fighterModel.ts`) and so sits above
 * everything a card's worth is reckoned from.
 */

/**
 * An entry: a technique that carries its user in to strike (a flying kick), so it attacks from
 * where it lands. Played from further off it is a charge, and meets a hold-off as a step does.
 */
export function isEntry(fighter: PlanFighter, card: Card, band: RangeBand): boolean {
  if (card.kind !== 'jutsu' || !isHarmful(card.technique)) return false;
  const to = moveDestination(fighter, card.technique);
  if (to === null || RANGE_BANDS.indexOf(to) >= RANGE_BANDS.indexOf(band)) return false;
  return canAttackFrom(fighter, to);
}

/**
 * Whether a card attacks from here: the kit reaches from this distance, the technique names a
 * reach that does (whatever the kit), or it is an entry.
 */
export function attacksFrom(fighter: PlanFighter, card: Card, band: RangeBand): boolean {
  if (canAttackFrom(fighter, band) || isEntry(fighter, card, band)) return true;
  return card.kind === 'jutsu' && namesReach(card.technique, band);
}
