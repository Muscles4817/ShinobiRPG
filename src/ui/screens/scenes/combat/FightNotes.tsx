import {
  fieldNote,
  fightHeading,
  readyDefences,
  type CombatView,
  type FightPlace,
  type ReadyDefence,
} from '@/game';

import { FightGuide } from './FightGuide';

/**
 * The plan screen's words around the scene (`docs/design/fight-screen-plan.md`): the round with
 * where it happens and how many a side; the one line saying what matters on the field; and what
 * meets a blow at each distance, the one where you stand stamped Ready.
 */

export function PlanHead({
  view,
  place,
}: {
  readonly view: CombatView;
  readonly place: FightPlace;
}) {
  const heading = fightHeading(view, place);
  return (
    <header className="scene-head plan-head">
      <div className="plan-title">
        <div>
          <h1>{heading.title}</h1>
          <p className="plan-place">{heading.phrase}</p>
        </div>
        <FightGuide />
      </div>
      {view.prompt && <p className="muted small">{view.prompt}</p>}
    </header>
  );
}

export function FieldNote({ view }: { readonly view: CombatView }) {
  const note = fieldNote(view);
  return note && <p className="field-note">{note}</p>;
}

export function IfHit({ view }: { readonly view: CombatView }) {
  const ready = readyDefences(view);
  if (ready.length === 0) return null;
  return (
    <section className="if-hit" aria-label="If you are hit">
      <h3 className="plan-heading">If you are hit</h3>
      <ul className="ready-list">
        {ready.map((r) => (
          <ReadyRow key={r.band} ready={r} stamped={r.here} />
        ))}
      </ul>
    </section>
  );
}

/** One distance's ready defence, stamped Ready when it is the one that answers. */
export function ReadyRow({
  ready,
  stamped,
}: {
  readonly ready: ReadyDefence;
  readonly stamped: boolean;
}) {
  return (
    <li className={stamped ? 'ready-here' : undefined}>
      <span className="small">{ready.where}</span>
      <b>{ready.defence}</b>
      {stamped && <span className="badge">Ready</span>}
    </li>
  );
}
