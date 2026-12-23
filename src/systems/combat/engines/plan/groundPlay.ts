import type { CombatGround, RangeBand } from '../../contract';
import type { Rng } from '@/core';

import { groundMiss, groundRule, withinGround } from '../../rules/ground';
import { concealmentOf } from '../../rules/verbs';
import { RANGE_LABEL } from '../../rules/range';
import { say, type PlanFighter, type Round } from './state';
import { tell } from '../../rules/telling';
import { bandOf, distanceBetween, type PairMove } from './distance';
import { SHUT_OUT, shutOut, withMoves } from './groups';
import { respaced } from './movers';

/**
 * The ground in a planned fight (`rules/ground.ts`): the opening line that names it, and the
 * distances it has room for, and the cover it gives anyone hiding. A fight that would be thrown or step past what the ground allows
 * (far range, in a room) stops at the walls.
 */

/** A hider as a seeker finds them on this ground: harder among trees or corners. */
export function inCover(ground: CombatGround | undefined, hider: PlanFighter): PlanFighter {
  const cover = groundRule(ground).cover;
  return cover === 0 ? hider : { ...hider, concealment: concealmentOf(hider) + cover };
}

/** An attack from far off lost among the trees or walls, for anyone not sure-footed there. */
export function lostToGround(round: Round, actor: PlanFighter, rng: Rng): string | null {
  const miss = groundMiss(round.ground, actor, bandOf(round, actor));
  if (miss <= 0 || !rng.chance(miss)) return null;
  return tell('{a.poss} attack is lost among the cover.', { a: actor });
}

/**
 * What the plan screen says of the ground, beside the prompt: its rules are for planning,
 * not the story. Nothing for an open arena.
 */
export function groundNote(ground: CombatGround | undefined): string | null {
  return ground === undefined || ground === 'arena' ? null : groundRule(ground).line;
}

function walls(to: RangeBand): string {
  return `The walls stop it short of ${RANGE_LABEL[to].toLowerCase()} range.`;
}

/**
 * Everyone moved to `to`, as far as the ground lets them (a vast blast): the fight's distance
 * and every pair's.
 */
export function movedTo(round: Round, to: RangeBand, line: string): Round {
  const at = withinGround(round.ground, to);
  return respaced(say(round, at === to ? line : walls(to)), { range: at });
}

/**
 * Some pairs moved, each as far as the ground lets it; every other pair keeps its distance. The
 * line tells a move only when one happened: with no pair changed, the story says `still` (what
 * happened instead), or nothing, never a move that wasn't made.
 */
export function pairsMoved(
  round: Round,
  moves: readonly PairMove[],
  line: string,
  still?: string,
): Round {
  const held = moves.map((move) => ({ ...move, to: withinGround(round.ground, move.to) }));
  const short = moves.find((move, i) => held[i]?.to !== move.to);
  const changed = held.filter((move) => distanceBetween(round, move.mover, move.from) !== move.to);
  if (changed.length === 0 && !short) return still === undefined ? round : say(round, still);
  if (changed.length === 0) return say(round, walls(short?.to ?? round.range));
  const distances = withMoves(round, changed);
  // A full side of a group leaves no room to be brought in (`groups.ts`).
  const out = shutOut(changed, { range: round.range, distances });
  const kept = out && round.fighters.find((f) => f.id === out.mover);
  const said = kept ? tell(SHUT_OUT, { a: kept }) : short ? walls(short.to) : line;
  return respaced(say(round, said), { range: round.range, distances });
}
