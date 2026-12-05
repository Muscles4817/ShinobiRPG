import type { RangeBand } from '../../contract';
import { canAttackFrom, namesReach } from '../../rules/kit';
import { RANGE_BANDS } from '../../rules/range';
import { effectsOf, isHarmful } from '../../rules/verbs';
import type { Card } from './cards';
import type { PlanFighter } from './state';

/**
 * Whether a card attacks from a distance in this fighter's kit. Kept apart from footwork
 * (`stepping.ts`), which reads the fighter's model (`fighterModel.ts`) and so sits above
 * everything a card's worth is reckoned from.
 */

/**
 * An entry: a technique that carries its user in to strike (a flying kick), so it attacks from
 * where it lands. Played from further off it is a charge, and meets a hold-off as a step does. An
 * entry names where it lands (validated): one that named nowhere would land at its user's home,
 * which their model reads from what reaches (`reachesFrom`), and this sits below the model.
 */
export function isEntry(fighter: PlanFighter, card: Card, band: RangeBand): boolean {
  if (card.kind !== 'jutsu' || !isHarmful(card.technique)) return false;
  const to = effectsOf(card.technique, 'move')[0]?.to ?? null;
  if (to === null || RANGE_BANDS.indexOf(to) >= RANGE_BANDS.indexOf(band)) return false;
  return canAttackFrom(fighter, to);
}

/**
 * Whether a card reaches a foe from where its user stands: the kit reaches from this distance,
 * or the technique names a reach that does (whatever the kit). Where a fighter fights
 * (`fighterModel.ts`) is read from this alone: an entry is worth what it does where it lands,
 * never where it set off from.
 */
export function reachesFrom(fighter: PlanFighter, card: Card, band: RangeBand): boolean {
  if (canAttackFrom(fighter, band)) return true;
  return card.kind === 'jutsu' && namesReach(card.technique, band);
}

/** Whether a card can be played as an attack from here: it reaches from here, or is an entry. */
export function attacksFrom(fighter: PlanFighter, card: Card, band: RangeBand): boolean {
  return reachesFrom(fighter, card, band) || isEntry(fighter, card, band);
}
