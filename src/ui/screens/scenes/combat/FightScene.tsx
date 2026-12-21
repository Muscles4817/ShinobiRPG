import { useMemo, useState } from 'react';

import {
  fightField,
  type ScoutingRead,
  type BackdropId,
  type CombatView,
  type FieldTag,
  type TimeSlot,
} from '@/game';

import { Backdrop } from '../../../art/Backdrop';
import type { HoverHandlers } from '../../../layout/useHoverPreview';

import { shortName, type ShortName } from './shortNames';

/**
 * The fight scene (`docs/design/fight-screen-plan.md`): the place the fight happens, by land and
 * time of day, with every fighter on it as a name tag in their side's colours. A group pressed
 * together stands inside a dotted red ring stamped "Locked"; the rest stand apart. Under each
 * fighter on the other side, a stamp gives their distance from the fighter picked at the top
 * (you, unless you tap a teammate). Tapping anyone reads them.
 */

interface FightSceneProps {
  readonly view: CombatView;
  readonly backdrop: BackdropId;
  readonly slot: TimeSlot;
  readonly reads: Readonly<Record<string, ScoutingRead>>;
  /** The fighter being read, lit. */
  readonly selected: string | null;
  readonly onSelect: (id: string) => void;
  /** On a wide window, the handlers that read a fighter while it is pointed at. */
  readonly previewFor?: (id: string) => HoverHandlers;
}

/** A foe likely to act before you, or after, says so on their seal. */
const PACE_TAG = { faster: 'Faster', slower: 'Slower', even: null } as const;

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
  short,
  picked,
  pace,
  onTap,
  hover,
}: {
  readonly tag: FieldTag;
  /** The word and seal that tell them apart from everyone else in the fight. */
  readonly short: ShortName;
  readonly picked: boolean;
  readonly pace: string | null;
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
        {short.mark}
        {pace && <span className={`pace ${pace.toLowerCase()}`}>{pace}</span>}
      </span>
      <span className="scene-name">{short.label}</span>
      {tag.distance && (
        <span className={`badge scene-distance ${tag.distance}`}>{tag.distanceWord}</span>
      )}
    </button>
  );
}

export function FightScene({
  view,
  backdrop,
  slot,
  reads,
  selected,
  onSelect,
  previewFor,
}: FightSceneProps) {
  const [from, setFrom] = useState<string | undefined>(undefined);
  const field = useMemo(() => fightField(view, from), [view, from]);
  const shorts = useMemo(
    () => new Map(view.combatants.map((c) => [c.id, shortName(c.name, view.combatants, c.id)])),
    [view.combatants],
  );
  return (
    <section
      className="fight-scene sky"
      data-slot={slot}
      data-land={backdrop}
      aria-label="The field"
    >
      <Backdrop id={backdrop} />
      <p className="scene-from">
        Distances from <b>{field.fromYou ? 'you' : field.fromName}</b>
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
            style={{ left: `${r.stampX}%`, top: `${r.stampY}%` }}
          >
            Locked
          </span>
        ))}
        {field.tags.map((t) => (
          <Tag
            key={t.id}
            tag={t}
            short={shorts.get(t.id) ?? shortName(t.name)}
            picked={t.side === 'player' ? t.id === field.from : t.id === selected}
            pace={PACE_TAG[reads[t.id]?.pace ?? 'even']}
            hover={previewFor?.(t.id)}
            onTap={() => {
              // A teammate tapped is read, and the distances are measured from them.
              if (t.side === 'player') setFrom(t.id);
              onSelect(t.id);
            }}
          />
        ))}
      </div>
    </section>
  );
}
