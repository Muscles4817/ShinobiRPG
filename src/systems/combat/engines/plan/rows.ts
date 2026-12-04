import { canReach, reachable, type RowAttack } from '../../rules/rows';
import { RANGE_BANDS, STRIKE_REACH, THROW_REACH } from '../../rules/range';
import { reachIn } from '../../rules/reach';
import { hasVerb } from '../../rules/verbs';
import { playsAnywhere, type Card, type Wielder } from './cards';
import { hangsSlack } from './puppets';
import type { PlanFighter } from './state';

/**
 * Rows in a planned fight: which foes a card can reach past the front row (`rules/rows.ts`
 * holds the rule). Blows and counters only reach up close, so a screened back row is out of
 * their reach; kunai, explosive tags, techniques that reach further (a blade art in a spear's
 * reach among them) and area techniques are not. Ask it through the gate (`gate.ts`), which
 * asks the distance and the means too.
 */

/** How a card reaches in this fighter's hands, as rows see it. Cards that don't attack reach anywhere. */
export function attackOf(card: Card, by: Wielder): RowAttack {
  if (playsAnywhere(card)) return { reach: RANGE_BANDS };
  switch (card.kind) {
    case 'strike':
      return { reach: card.reach ?? STRIKE_REACH };
    case 'counter':
      return { reach: card.waits === 'thrown' ? THROW_REACH : STRIKE_REACH };
    case 'throw':
      return { reach: THROW_REACH };
    case 'jutsu':
      return { reach: reachIn(by, card.technique), area: hasVerb(card.technique, 'area') };
    case 'step':
      return { reach: RANGE_BANDS };
  }
}

/** Those who hold a line: a puppet hanging slack on its threads is no wall (`puppets.ts`). */
function holdingTheLine(fighters: readonly PlanFighter[]): PlanFighter[] {
  return fighters.filter((f) => !hangsSlack({ fighters: [...fighters] }, f));
}

/** Whether a card in this fighter's hands can reach this foe past their front row. */
export function canHit(
  by: Wielder,
  card: Card,
  foe: PlanFighter,
  fighters: readonly PlanFighter[],
): boolean {
  return canReach(attackOf(card, by), foe, holdingTheLine(fighters));
}

/** The foes a card in this fighter's hands can reach past their front row. */
export function hittable(
  by: Wielder,
  card: Card,
  foes: readonly PlanFighter[],
  fighters: readonly PlanFighter[],
): PlanFighter[] {
  return reachable(attackOf(card, by), foes, holdingTheLine(fighters));
}
