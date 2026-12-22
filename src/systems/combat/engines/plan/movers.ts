import { distanceBetween, type Spacing } from './distance';
import type { PlanFighter, Round } from './state';

/**
 * Who moved, noted as each move happens: every place a turn changes where fighters stand goes
 * through `respaced`, which notes the fighters of each pair whose distance it changed. A turn's
 * lines are told with everyone noted in it (`staging.ts`), so a line that says someone moved holds
 * though another move in the same turn brought them back to where they started.
 */

type Field = Spacing & { readonly fighters: readonly PlanFighter[] };

/** Those (by id) whose distance from a foe differs between the two. */
export function pairsChanged(before: Field, after: Field): string[] {
  const moved = new Set<string>();
  for (const a of after.fighters) {
    for (const b of after.fighters) {
      if (a.side === b.side || a.id > b.id) continue;
      if (distanceBetween(before, a.id, b.id) === distanceBetween(after, a.id, b.id)) continue;
      moved.add(a.id);
      moved.add(b.id);
    }
  }
  return [...moved];
}

/** The round with everyone standing as `next` says, and whoever that moved noted. */
export function respaced(round: Round, next: Spacing): Round {
  const { distances: _was, ...rest } = round;
  const placed: Round = {
    ...rest,
    range: next.range,
    ...(next.distances ? { distances: next.distances } : {}),
  };
  const moved = pairsChanged(round, placed);
  if (moved.length === 0) return placed;
  return { ...placed, movers: [...new Set([...(round.movers ?? []), ...moved])] };
}
