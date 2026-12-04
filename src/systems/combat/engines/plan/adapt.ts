import type { RangeBand } from '../../contract';
import type { Commitment } from '../../rules/commitment';
import type { Card } from './cards';
import { readOf, styleOf } from './reads';
import type { DefenceKind, PlanFighter, Reads } from './state';

/**
 * Foes put what they've read to use. In a fight, an attack that beats the defence they've seen
 * you keep at this distance comes first (a guard-breaker or flurry on a Guard, an illusion or a
 * sure technique on a Dodge, anything but a blow on a Counter, an illusion on a substitution),
 * and a blow that walks into a seen Counter is held back. Between rounds they rethink the
 * defence they keep (`rethink.ts`). They only answer with cards they have, and only habits
 * they've seen.
 */

/** A hand-to-hand blow up close: what a Counter answers. */
function handToHand(card: Card): boolean {
  if (card.kind === 'strike') return true;
  if (card.kind !== 'jutsu') return false;
  const art = card.technique.discipline;
  return art === 'taijutsu' || art === 'kenjutsu';
}

/** Whether an attack gets past a defence its target has shown. */
export function beats(card: Card, defence: DefenceKind): boolean {
  const style = styleOf(card);
  if (!style) return false;
  switch (defence) {
    case 'guard':
      return style === 'break' || style === 'flurry';
    case 'dodge':
      return style === 'illusion' || style === 'sure';
    case 'counter':
      return !handToHand(card);
    case 'swap':
    case 'spin':
      return style === 'illusion';
  }
}

/** Whether an attack walks straight into a defence its target has shown. */
export function walksInto(card: Card, defence: DefenceKind): boolean {
  return defence === 'counter' && handToHand(card);
}

/**
 * A commitment shows as plainly as a defence kept (`docs/design/defence-plan.md` 3.4, breaking a
 * turtle): a Brace is met as a Guard (a break goes through it), an Evade as a Dodge.
 */
const COMMITTED_AS: Readonly<Record<Commitment, DefenceKind>> = {
  brace: 'guard',
  evade: 'dodge',
  counter: 'counter',
  'counter-blade': 'counter',
  'counter-thrown': 'counter',
  'look-away': 'counter',
};

/** The defence a target is committed to now, else the one they have been seen to keep here. */
export function seenDefence(
  reads: Reads | undefined,
  target: PlanFighter | undefined,
  band: RangeBand,
): DefenceKind | undefined {
  if (!target) return undefined;
  return target.committed
    ? COMMITTED_AS[target.committed]
    : readOf(reads, target.id).defences[band];
}
