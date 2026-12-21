import type { Rng } from '@/core';

import type { RangeBand } from '../../contract';
import { alive } from '../../rules/body';
import { tell } from '../../rules/telling';
import { cardId, fitsBand, isOffence, meansMissing, needsAim, type Card } from './cards';
import { distanceBetween, type FieldSpacing } from './distance';
import { fitsTarget } from './fitting';
import { canHit } from './rows';
import { opponentsOf } from './senses';
import { attacksFrom } from './attacking';
import { fighterIn, say, type PlanFighter, type PlanState, type Round } from './state';
import type { Barred } from './traceShape';

/**
 * The gate: the one answer to "can this fighter use this card on this target, as things stand?"
 * Every chooser asks it (a slot, instinct, the aid to a held friend, the kit, a hold-off shot, a
 * cover stepping in, a shadow clone taking the blow), and resolution asks it again as the card
 * is played, so nothing lands that the gate refused. It asks, in order:
 *
 * - the means: what the card needs in hand (a blade art a blade, `meansMissing`);
 * - the reach: the card's reach in this fighter's hands (`fitsBand`, a blade art as far as the
 *   weapon held) at the distance between this pair (`distanceBetween`), never the distance to
 *   the foe they happen to face, with their kit's (an archer's) and an entry's way in
 *   (`attacksFrom`);
 * - the line: a blow up close can't get past the target's front row (`canHit`);
 * - the fit: the technique can work on this target (`fitsTarget`).
 *
 * A card aimed at no one (an area, a defence, gathering) asks only its means here; what an area
 * catches is its own rule. Whether a fighter can play an aimed card at all is whether anyone
 * passes (`reachesAnyone`), not whether it reaches the nearest foe.
 */

/** Whether an attack reaches across a pair's distance in this fighter's hands. */
export function reachesAcross(actor: PlanFighter, card: Card, band: RangeBand): boolean {
  return fitsBand(card, band, actor) && attacksFrom(actor, card, band);
}

/** Why this fighter can't use this card on this target now, or null when they can. */
export function canTarget(
  round: FieldSpacing,
  actor: PlanFighter,
  card: Card,
  target: PlanFighter,
): Barred | null {
  if (meansMissing(actor, card) !== null) return 'no-means';
  if (!needsAim(card)) return null;
  if (!reachesAcross(actor, card, distanceBetween(round, actor.id, target.id))) {
    return 'out-of-reach';
  }
  if (!canHit(actor, card, target, round.fighters)) return 'behind-the-line';
  return fitsTarget(round, actor, card, target) ? null : 'unfit';
}

/** The fighters among `foes` the gate lets this card be used on. */
export function targetsFor(
  round: FieldSpacing,
  actor: PlanFighter,
  card: Card,
  foes: readonly PlanFighter[],
): PlanFighter[] {
  return foes.filter((f) => canTarget(round, actor, card, f) === null);
}

/**
 * Whether an aimed card reaches any standing foe from where this fighter stands: what makes it
 * a card they can play now, wherever the nearest foe is. A card aimed at no one asks the
 * distance they stand at (`bandOf`).
 */
export function reachesAnyone(round: FieldSpacing, actor: PlanFighter, card: Card): boolean {
  return opponentsOf(round.fighters, actor).some(
    (f) => alive(f) && reachesAcross(actor, card, distanceBetween(round, actor.id, f.id)),
  );
}

/**
 * Where a card is aimed: the foe chosen, if the gate lets it at them; else one of the open
 * foes it lets it at, at random; else no one.
 */
export function aimFitting(
  round: Round,
  aiming: {
    actor: PlanFighter;
    card: Card;
    aim: PlanFighter | undefined;
    open: readonly PlanFighter[];
    rng: Rng;
  },
): PlanFighter | undefined {
  const { actor, card, aim, open, rng } = aiming;
  if (!aim || !isOffence(card) || canTarget(round, actor, card, aim) === null) return aim;
  const reachable = targetsFor(round, actor, card, open);
  return reachable.length === 0 ? undefined : rng.pick(reachable);
}

/** What the story says when resolution turns an attack back at the gate. */
const TURNED_BACK: Readonly<Record<Exclude<Barred, 'unfit'>, string>> = {
  'no-means': '{a} reach{a.es} for a weapon that isn’t in {a.poss} hand.',
  'out-of-reach': '{t} {t.is} out of {a.poss} reach.',
  'behind-the-line': '{a} can’t get past the front row to {t}.',
};

/**
 * The gate as a card is played: an attack it refuses is not played, told why, and kept as a
 * breach (the first of the fight), since a sound chooser never sends one. A technique that
 * can't work on its target goes ahead, and the technique tells why it did nothing
 * (`fittingTargets`). Null when the card may be played.
 */
export function turnedBack(
  round: Round,
  turn: { readonly actor: PlanFighter; readonly target: PlanFighter | undefined },
  card: Card,
): Round | null {
  const actor = fighterIn(round, turn.actor.id) ?? turn.actor;
  const target = turn.target && (fighterIn(round, turn.target.id) ?? turn.target);
  if (!target || !isOffence(card)) return null;
  const barred = canTarget(round, actor, card, target);
  if (barred === null || barred === 'unfit') return null;
  const breach = { actor: actor.id, card: cardId(card), target: target.id, barred };
  const told = say(round, tell(TURNED_BACK[barred], { a: actor, t: target }));
  return round.breach ? told : { ...told, breach };
}

/** The fight's first breach of the gate: the one kept, or this exchange's. */
export function firstBreach(state: PlanState, end: Round): Pick<PlanState, 'breach'> {
  const breach = state.breach ?? end.breach;
  return breach ? { breach } : {};
}
