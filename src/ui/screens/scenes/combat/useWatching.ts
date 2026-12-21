import { useCallback, useState } from 'react';

import { readyDefences, type CombatantView, type CombatView, type ReadyDefence } from '@/game';

/**
 * Where watching a staged fight stands. The stage is set by what the fight's story holds, never by
 * what you pressed: lines you haven't watched are staged from where you left off as soon as they
 * exist, and the stage holds once they have played until you go back to plan. A step still being
 * played (off the page's thread) has no lines yet, so nothing is staged, held or let go for it,
 * and its round can't be skipped before it arrives.
 */

export interface Watching {
  /** The story event the beats on the stage start at (`storyEnd` places). */
  readonly from: number;
  /** How far into the story you have watched. */
  readonly seen: number;
  /** The stage stays up after its beats until you go back to plan. */
  readonly holding: boolean;
  /** How things stood when you last played on. */
  readonly before: StageStart | null;
}

/** How things stood when you last played on: where the stage starts its beats from. */
export interface StageStart {
  /** Everyone, for the gauges and the first beat. */
  readonly combatants: readonly CombatantView[];
  /**
   * The field: the stage draws its groups while the beats play, since a beat carries one
   * distance and not every pair, and the field as it ends only once they have played.
   */
  readonly spacing: CombatView['spacing'] | null;
  /**
   * Your ready defences, as the plan set them for the round (`readyDefences`): the view offers
   * them only at the card table, so they are kept from there through the round's exchanges.
   */
  readonly ready: readonly ReadyDefence[];
}

/** Watching from the end of a story of `length` events, with nothing on the stage. */
function caughtUp(length: number): Watching {
  return { from: length, seen: length, holding: false, before: null };
}

/**
 * Where watching should stand for a story of `length` events, or null when it already does. Turn by
 * turn (`staged` false) the log is the screen, so it keeps up and a finished fight stages only
 * its end. Staged, lines not yet watched are put on the stage from where you left off, and held.
 * A log shorter than what was watched is another fight's: start over at its end.
 */
export function nextWatching(watch: Watching, length: number, staged: boolean): Watching | null {
  if (length < watch.seen) return caughtUp(length);
  if (!staged) return watch.from === length && watch.seen === length ? null : caughtUp(length);
  if (length === watch.seen) return null;
  if (watch.from === watch.seen && watch.holding) return null;
  return { ...watch, from: watch.seen, holding: true };
}

/** The stage's start as you play on from `view`, the ready defences kept from the card table. */
export function stageStart(view: CombatView, previous: StageStart | null): StageStart {
  const offered = readyDefences(view);
  const ready = offered.length > 0 ? offered : (previous?.ready ?? []);
  return { combatants: view.combatants, spacing: view.spacing ?? null, ready };
}

export function useWatching(length: number, staged: boolean) {
  const [watch, setWatch] = useState<Watching>(() => caughtUp(length));
  // Adjusting state while rendering (React's pattern for "state from changed props"): React
  // renders again at once, before anything is painted, so new lines are never shown unstaged.
  const next = nextWatching(watch, length, staged);
  if (next) setWatch(next);
  /** You play on: everyone as they stand now is how the stage begins. */
  const playOn = useCallback((view: CombatView) => {
    setWatch((w) => ({ ...w, before: stageStart(view, w.before) }));
  }, []);
  /** The last beat on the stage has played (or been skipped to). */
  const watched = useCallback(() => {
    setWatch((w) => (w.seen === length ? w : { ...w, seen: length }));
  }, [length]);
  /** Back to the card table. */
  const plan = useCallback(() => {
    setWatch((w) => ({ ...w, holding: false }));
  }, []);
  return { watch: next ?? watch, playOn, watched, plan };
}
