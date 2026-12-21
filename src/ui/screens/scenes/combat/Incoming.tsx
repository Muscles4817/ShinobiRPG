import type { RangeBand, ReadyDefence } from '@/game';

import { KeyCap } from '../../../layout/KeyHint';
import { ReadyRow } from './FightNotes';

/**
 * The stop when something comes at you (`usePlayback`'s stop for you): the defence you keep ready
 * at the distance the beat stands at, and Carry on. The round has already been fought, so nothing
 * here is chosen, and what actually met the blow is the beat's own line (`react.ts` decides it:
 * a daze, a clone or a counter can come first). Changing the defence waits for the plan after
 * the round (`docs/design/fight-screen-plan.md`, "Incoming").
 */
export function Incoming({
  ready,
  range,
  onCarryOn,
}: {
  /** Your ready defences for the round, as the plan set them. */
  readonly ready: readonly ReadyDefence[];
  /** The distance the beat stands at. */
  readonly range: RangeBand | null | undefined;
  readonly onCarryOn: () => void;
}) {
  const meets = ready.find((d) => d.band === range);
  return (
    <section className="incoming" aria-label="Coming at you">
      <p className="incoming-paused">Paused: something is coming at you</p>
      {meets && (
        <>
          <h3 className="plan-heading">Kept ready there</h3>
          <ul className="ready-list single">
            <ReadyRow ready={meets} stamped={meets.held} />
          </ul>
          <p className="incoming-note">
            The beat’s line says what met it. You set this before the round; to change it, go back
            to the plan after the round.
          </p>
        </>
      )}
      <button type="button" className="btn play carry-on" onClick={onCarryOn}>
        Carry on <KeyCap name="Enter" />
      </button>
    </section>
  );
}
