import { useState } from 'react';

import { fightField, type BackdropId, type CombatView, type FieldTag } from '@/game';

import { Backdrop } from '../../../art/Backdrop';
import type { HoverHandlers } from '../../../layout/useHoverPreview';

import { shortName } from './shortNames';

/**
 * The fight scene (`docs/design/fight-screen-plan.md`): the place the fight happens, by land and
 * time of day, with every fighter on it as a name tag in their side's colours. A group pressed
 * together stands inside a dotted red ring stamped "Locked"; the rest stand apart. Under each
 * fighter on the other side, a stamp gives their distance from the fighter picked at the top
 * (you, unless you tap a teammate). Tapping a foe reads them.
 */

const DISTANCE_WORD = { close: 'Close', mid: 'Mid', far: 'Far' } as const;

interface FightSceneProps {
  readonly view: CombatView;
  readonly backdrop: BackdropId;
  readonly slot: string;
  /** The foe being read, lit. */
  readonly selected: string | null;
  readonly onSelect: (id: string) => void;
  /** On a wide window, the handlers that read a fighter while it is pointed at. */
  readonly previewFor?: (id: string) => HoverHandlers;
}

/** What a tag says to a screen reader: who, and where they stand. */
function tagLabel(tag: FieldTag): string {
  const parts = [
    tag.name,
    tag.down && 'down',
    tag.backRow && 'back row',
    tag.locked && 'locked in close',
    tag.distance && `${tag.distance} range`,
  ];
  return parts.filter(Boolean).join(', ');
}

function Tag({
  tag,
  label,
  picked,
  onTap,
  hover,
}: {
  readonly tag: FieldTag;
  /** The word that tells them apart from everyone else in the fight (`shortName`). */
  readonly label: string;
  readonly picked: boolean;
  readonly onTap: () => void;
  readonly hover: HoverHandlers | undefined;
}) {
  const state = [tag.side, tag.down && 'down', tag.hidden && 'hidden', picked && 'picked']
    .filter(Boolean)
    .join(' ');
  return (
    <button
      type="button"
      className={`scene-tag ${state}`}
      style={{ left: `${tag.x}%`, top: `${tag.y}%` }}
      data-fighter={tag.id}
      aria-pressed={picked}
      aria-label={tagLabel(tag)}
      onClick={onTap}
      {...hover}
    >
      <span className="scene-seal" aria-hidden="true">
        {tag.seal}
      </span>
      <span className="scene-name">{label}</span>
      {tag.distance && (
        <span className={`badge scene-distance ${tag.distance}`}>
          {DISTANCE_WORD[tag.distance]}
        </span>
      )}
    </button>
  );
}

export function FightScene({
  view,
  backdrop,
  slot,
  selected,
  onSelect,
  previewFor,
}: FightSceneProps) {
  const [from, setFrom] = useState<string | undefined>(undefined);
  const field = fightField(view, from);
  const you = view.combatants.find((c) => c.side === 'player')?.id;
  return (
    <section
      className="fight-scene sky"
      data-slot={slot}
      data-land={backdrop}
      aria-label="The field"
    >
      <Backdrop id={backdrop} />
      <p className="scene-from">
        Distances from <b>{field.from === you ? 'you' : field.fromName}</b>
      </p>
      <div className="scene-ground">
        <svg
          className="scene-marks"
          viewBox="0 0 100 100"
          preserveAspectRatio="none"
          aria-hidden="true"
        >
          {field.marks.map((m) => (
            <line
              key={`${m.kind}:${m.x1},${m.y1}:${m.x2},${m.y2}`}
              className={`scene-line ${m.kind} ${m.side}`}
              x1={m.x1}
              y1={m.y1}
              x2={m.x2}
              y2={m.y2}
            />
          ))}
          {field.rings.map((r) => (
            <ellipse key={r.ids.join('|')} cx={r.cx} cy={r.cy} rx={r.rx} ry={r.ry} />
          ))}
        </svg>
        {field.rings.map((r) => (
          <span
            key={r.ids.join('|')}
            className="badge scene-locked"
            style={{ left: `${r.cx - r.rx * 0.45}%`, top: `${r.cy - r.ry}%` }}
          >
            Locked
          </span>
        ))}
        {field.tags.map((t) => (
          <Tag
            key={t.id}
            tag={t}
            label={shortName(t.name, view.combatants, t.id).label}
            picked={t.side === 'player' ? t.id === field.from : t.id === selected}
            hover={t.side === 'enemy' ? previewFor?.(t.id) : undefined}
            onTap={() => {
              if (t.side === 'player') setFrom(t.id);
              else onSelect(t.id);
            }}
          />
        ))}
      </div>
    </section>
  );
}
