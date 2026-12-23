import type { RangeBand } from '../../contract';
import { RANGE_BANDS } from '../../rules/range';
import { spins } from '../../rules/verbs';
import { cardId, findCard, fitsBand, isReaction, reactionsFor, type Card } from './cards';
import { isDazed } from './daze';
import { readsInTheMoment } from './judgement';
import { hangsSlack } from './puppets';
import type { CardId, PlanFighter, Reactions, Round } from './state';
import { bandOf } from './distance';

export type { Reactions } from './state';

/**
 * What a fighter keeps ready besides their action slots: one defence per distance (Guard,
 * Dodge, Counter or a substitution they know) that reacts on its own when they're hit there,
 * and the distance they fight at, which they step towards on their own (`priority.ts`). Neither
 * takes a slot. Fights saved before these existed kept their defences in the slots, so a
 * fighter without readiness reads their first slotted defence instead.
 */

export const NO_REACTIONS: Reactions = { close: null, mid: null, far: null };

/** Where a fighter fights: a distance to make for, or null to fight wherever they stand. */
export type KeepAt = RangeBand | null;

type Ready = Pick<
  PlanFighter,
  'loadout' | 'techniques' | 'items' | 'reactions' | 'attributes' | 'gear'
>;

function fitting(fighter: Ready, id: CardId | null, band: RangeBand): Card | null {
  if (id === null) return null;
  const card = findCard(fighter, id);
  return card && isReaction(card) && fitsBand(card, band, fighter) ? card : null;
}

/** The defence this fighter has ready at this distance, if any. */
export function reactionAt(fighter: Ready, band: RangeBand): Card | null {
  if (fighter.reactions) return fitting(fighter, fighter.reactions[band] ?? null, band);
  const legacy = fighter.loadout[band].find((s) => fitting(fighter, s.card, band) !== null);
  return legacy ? fitting(fighter, legacy.card, band) : null;
}

/** The defences a fighter could keep ready at each distance, best first as the plan prefers. */
export function reactionChoices(fighter: Ready, band: RangeBand): Card[] {
  return reactionsFor(fighter, band);
}

/** Every defence a fighter could keep at a distance, the one kept now first, each once. */
export function defenceOptions(fighter: Ready, band: RangeBand): Card[] {
  const kept = reactionAt(fighter, band);
  const all = [...(kept ? [kept] : []), ...reactionChoices(fighter, band)];
  return all.filter((card, i) => all.findIndex((c) => cardId(c) === cardId(card)) === i);
}

/** A fighter keeping this defence at a distance (`null`: none), the others as they keep them now. */
export function withReaction<F extends PlanFighter>(
  fighter: F,
  band: RangeBand,
  id: CardId | null,
): F {
  const reactions = { ...(fighter.reactions ?? defaultReactions(fighter)), [band]: id };
  return { ...fighter, reactions };
}

/**
 * The defence a plan keeps ready by default: a substitution when the kit has one (a spin
 * first), then a Guard, then a Dodge. A plain swap escapes one hit a round and is spent on the
 * first that comes, while a Guard meets every blow, so only a mind that reads the fight keeps a
 * swap ready by default; a duller one keeps its Guard up (the content bench measured a fresh
 * graduate keeping their academy swap ready winning far less often against D-rank foes). A plan
 * with a defence beats one without far more often than any extra attack makes up for, so every
 * distance keeps one.
 */
export function defaultReactions(fighter: Ready): Reactions {
  const pick = (band: RangeBand): CardId | null => {
    const choices = reactionChoices(fighter, band);
    // A spin (Palm Rotation) is never spent, so it beats a plain swap.
    const swaps = choices.filter((c): c is Extract<Card, { kind: 'jutsu' }> => c.kind === 'jutsu');
    const spin = swaps.find((c) => spins(c.technique));
    const swap = spin ?? (readsInTheMoment(fighter) ? swaps[0] : undefined);
    const best = swap ?? choices.find((c) => c.kind === 'guard') ?? choices[0];
    return best ? cardId(best) : null;
  };
  const [close = null, mid = null, far = null] = RANGE_BANDS.map(pick);
  return { close, mid, far };
}

/**
 * A remembered set of reactions, kept where it still fits the fighter; anywhere it doesn't
 * (a technique since forgotten, a Counter remembered for range), the default takes its place.
 */
export function cleanReactions(fighter: Ready, reactions: Reactions): Reactions {
  const fallback = defaultReactions(fighter);
  const keep = (band: RangeBand) =>
    fitting(fighter, reactions[band], band) ? reactions[band] : fallback[band];
  return { close: keep('close'), mid: keep('mid'), far: keep('far') };
}

/**
 * The defence that can react: reeling from a daze, a fighter can still put a guard up, but not
 * dodge or swap out; on the move (they stepped this exchange), a Guard can't be set, though a
 * Dodge or a swap still works.
 */
export function readyDefences(
  target: PlanFighter,
  round: Pick<Round, 'range' | 'distances' | 'number' | 'fighters'>,
): Card[] {
  const kept = reactionAt(target, bandOf(round, target));
  // Hands on a channelled hold leave none for a defence, and slack threads none for a puppet.
  // Caught waiting on a counter read wrong, nothing comes up (`counter.ts`).
  if (!kept || target.holding || target.exposed || hangsSlack(round, target)) return [];
  // Reeling, or gathering their strength, only a Guard still comes up (`gather.ts`).
  if ((isDazed(target) || target.gathering === true) && kept.kind !== 'guard') return [];
  const stance = kept.kind === 'guard';
  return target.movedAt === round.number && stance ? [] : [kept];
}
