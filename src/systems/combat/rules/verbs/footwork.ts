import type { Discipline } from '@/systems/techniques';

import type { CombatTechnique, RangeBand } from '../../contract';
import { isHarmful } from './profiles';
import { effectsOf } from './use';

/**
 * Move and substitute: footwork no one contests, and a defence that leaves a decoy where the
 * blow lands. A move takes its user straight to a distance: the one it names, else wherever
 * they fight best. A substitution swaps its user out of a hit that would land, physical or
 * ninjutsu, for its chakra (how often is the engine's call: once a round in Plan & Watch); an
 * illusion strikes the mind, so it can't.
 */

/** Where a technique's move says it lands, or null when it has no move or names nowhere. */
export function namedMoveGoal(technique: CombatTechnique): RangeBand | null {
  return effectsOf(technique, 'move')[0]?.to ?? null;
}

/**
 * Where a technique's move takes its user, or null when it has none: where it names, else
 * `home` (asked only then, since where a fighter makes for takes reading their whole kit).
 */
export function moveGoal(technique: CombatTechnique, home: () => RangeBand): RangeBand | null {
  if (effectsOf(technique, 'move').length === 0) return null;
  return namedMoveGoal(technique) ?? home();
}

/**
 * Why a technique's move can't work as written, or null. A move that strikes is an entry, and an
 * entry names where it lands: a fight reads its landing below the fighter's model (`isEntry`),
 * where a move that named nowhere could not ask where its user makes for. A move that only puts
 * its user somewhere (a body flicker) may name nowhere and lands where they make for.
 */
export function landingProblem(technique: Pick<CombatTechnique, 'effects'>): string | null {
  const unnamed = technique.effects.some((e) => e.verb === 'move' && e.to === undefined);
  return unnamed && isHarmful(technique) ? 'a move that strikes and names nowhere to land' : null;
}

/**
 * Whether a substitution is a spin (Palm Rotation): it turns aside every hit it meets instead of
 * swapping out of the first, so it is never spent while its chakra lasts.
 */
export function spins(technique: CombatTechnique): boolean {
  return effectsOf(technique, 'substitute').some((effect) => effect.spins === true);
}

/** Whether a substitution can swap out of an attack (a technique's art, or none for a blow). */
export function substitutable(discipline: Discipline | undefined): boolean {
  return discipline !== 'genjutsu';
}
