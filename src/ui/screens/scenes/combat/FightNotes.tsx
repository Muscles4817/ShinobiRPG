import { fieldNote, fightHeading, readyDefences, type CombatView, type FightPlace } from '@/game';

import { FightGuide } from './FightGuide';

/**
 * The plan screen's words around the scene (`docs/design/fight-screen-plan.md`): the round with
 * where it happens and how many a side; the one line saying what matters on the field; and what
 * meets a blow at each distance, the one where you stand stamped Ready.
 */

const WHERE_HIT = { close: 'Up close', mid: 'At mid range', far: 'Far off' } as const;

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
      <ul>
        {ready.map((r) => (
          <li key={r.band} className={r.here ? 'ready-here' : undefined}>
            <span className="small">{WHERE_HIT[r.band]}</span>
            <b>{r.defence}</b>
            {r.here && <span className="badge">Ready</span>}
          </li>
        ))}
      </ul>
    </section>
  );
}
