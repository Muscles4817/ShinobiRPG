import type { CombatEvent } from '../../storyContract';
import { DAZED } from './statusNames';

/**
 * Whether the story of a stretch of the fight shows a fighter caught unready: dazed, their guard
 * smashed, or left open by a counter read wrong. Read from the events (`storyContract.ts`), so a
 * read of the round says it only when the round did it.
 */

/** The events of the round under way: from its opening divider on (all of them, if trimmed). */
export function roundEvents(story: readonly CombatEvent[]): readonly CombatEvent[] {
  let opened = story.length - 1;
  while (opened >= 0) {
    const e = story[opened];
    if (e?.kind === 'told' && e.opensRound === true) return story.slice(opened);
    opened -= 1;
  }
  return story;
}

function caught(e: CombatEvent, who: string): boolean {
  if (e.kind === 'status') return e.who === who && e.statuses.includes(DAZED);
  if (e.kind !== 'told') return false;
  return (e.reactions ?? []).some(
    (r) => r.by === who && (r.reaction === 'guard-broken' || r.reaction === 'counter-missed'),
  );
}

/** Whether these events show `who` caught unready. */
export function caughtUnready(events: readonly CombatEvent[], who: string): boolean {
  return events.some((e) => caught(e, who));
}
