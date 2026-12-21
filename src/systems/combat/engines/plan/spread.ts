import type { Spread } from '@/systems/techniques';

import type { CombatTechnique } from '../../contract';
import { alive } from '../../rules/body';
import { groundRule } from '../../rules/ground';
import { effectsOf, isHarmful } from '../../rules/verbs';
import { distanceBetween, facing } from './distance';
import { groupsIn } from './engaged';
import { opponentsOf, type Turn } from './senses';
import type { PlanFighter, Round } from './state';

/**
 * Whom a technique reaches, by its spread (`docs/design/engagement-groups-plan.md`, "Big moves";
 * `Spread` in the techniques system): one aimed at a single foe reaches them; a splash or an area
 * lands on the patch of ground its centre stands on (their group, both sides, or, out of any group,
 * the foes who stand as far from the maker as they do), a splash more easily slipped by all but
 * its centre (`avoid.ts`); a vast one reaches every foe. In close quarters any spread but a single
 * one also catches the maker's own side (never the maker).
 */

/** A technique's spread: its declared one; a bare setup's area reaches everyone, as it always did. */
export function spreadOf(t: CombatTechnique): Spread {
  if (t.spread) return t.spread;
  return effectsOf(t, 'area').length > 0 ? 'vast' : 'single';
}

/** Where a splash or an area is aimed: its target, else the foe its maker faces. */
export function centreOf(round: Round, turn: Turn): PlanFighter | undefined {
  return turn.target ?? facing(round, turn.actor);
}

/** In close quarters, a spread also catches its maker's own side (never the maker). */
function caughtBy(round: Round, turn: Turn): PlanFighter[] {
  if (!groundRule(round.ground).closeQuarters) return [];
  return round.fighters.filter(
    (f) => f.side === turn.actor.side && f.id !== turn.actor.id && alive(f),
  );
}

/** The patch of ground a centre stands on, everyone on it but the maker. */
function patchOf(round: Round, maker: PlanFighter, centre: PlanFighter): PlanFighter[] {
  const groups = groupsIn(round);
  const group = groups.find((g) => g.includes(centre.id));
  if (group) {
    return round.fighters.filter((f) => group.includes(f.id) && f.id !== maker.id && alive(f));
  }
  const band = distanceBetween(round, maker.id, centre.id);
  const grouped = new Set(groups.flat());
  return opponentsOf(round.fighters, maker).filter(
    (f) =>
      f.id === centre.id || (!grouped.has(f.id) && distanceBetween(round, maker.id, f.id) === band),
  );
}

/** Everyone a technique reaches as it is used. */
export function reachedBy(round: Round, turn: Turn, t: CombatTechnique): PlanFighter[] {
  if (!isHarmful(t)) return [];
  const spread = spreadOf(t);
  if (spread === 'single') return turn.target ? [turn.target] : [];
  const caught = caughtBy(round, turn);
  if (spread === 'vast') return [...opponentsOf(round.fighters, turn.actor), ...caught];
  const centre = centreOf(round, turn);
  if (!centre) return [];
  const patch = patchOf(round, turn.actor, centre);
  return [...patch, ...caught.filter((f) => !patch.includes(f))];
}

/** Whether a foe is caught at the edge of a splash, not at its centre. */
export function splashedAt(
  round: Round,
  turn: Turn,
  foe: PlanFighter,
  t: CombatTechnique,
): boolean {
  return spreadOf(t) === 'splash' && centreOf(round, turn)?.id !== foe.id;
}
