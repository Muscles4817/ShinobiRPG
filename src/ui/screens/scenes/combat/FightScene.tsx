import { useMemo, useState, type ReactNode } from 'react';

import {
  fightField,
  fightNames,
  type ShortName,
  type ScoutingRead,
  type BackdropId,
  type CombatView,
  type FieldTag,
  type RangeBand,
  type FightField,
  type FightNames,
  type TimeSlot,
} from '@/game';

import { Backdrop } from '../../../art/Backdrop';
import type { HoverHandlers } from '../../../layout/useHoverPreview';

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

/** A tap on a tag, on the plan screen: picked, what tapping does, and its pointer preview. */
interface Tappable {
  readonly picked: boolean;
  readonly onTap: () => void;
  readonly hover: HoverHandlers | undefined;
}

function Tag({
  tag,
  short,
  pace,
  marks,
  tap,
}: {
  readonly tag: FieldTag;
  /** The word and seal that tell them apart from everyone else in the fight. */
  readonly short: ShortName;
  readonly pace?: string | null;
  /** On the watch stage: acting, or struck. */
  readonly marks?: string | false;
  /** On the plan screen; a stage you only watch has nothing to tap. */
  readonly tap?: Tappable;
}) {
  const state = [
    tag.side,
    tag.down && 'down',
    tag.hidden && 'hidden',
    tap?.picked && 'picked',
    marks,
  ]
    .filter(Boolean)
    .join(' ');
  const body = (
    <>
      <span className="scene-seal" aria-hidden="true">
        {short.mark}
        {pace && <span className={`pace ${pace.toLowerCase()}`}>{pace}</span>}
      </span>
      <span className="scene-name">{short.label}</span>
      {tap && tag.distance && (
        <span className={`badge scene-distance ${tag.distance}`}>{tag.distanceWord}</span>
      )}
    </>
  );
  const common = {
    className: `scene-tag ${state}`,
    style: { left: `${tag.x}%`, top: `${tag.y}%` },
    'data-fighter': tag.id,
    'aria-label': tagLabel(tag),
  };
  if (!tap) {
    return (
      <span role="img" {...common}>
        {body}
      </span>
    );
  }
  return (
    <button type="button" {...common} aria-pressed={tap.picked} onClick={tap.onTap} {...tap.hover}>
      {body}
    </button>
  );
}

/** The place, and on it the rings, the lines and the stamps every scene draws; its tags passed in. */
function Scene({
  field,
  backdrop,
  slot,
  head,
  children,
}: {
  readonly field: FightField;
  readonly backdrop: BackdropId;
  readonly slot: TimeSlot;
  /** Over the place: who measures the distances, or how far apart the beat stands. */
  readonly head?: ReactNode;
  readonly children: ReactNode;
}) {
  return (
    <section
      className="fight-scene sky"
      data-slot={slot}
      data-land={backdrop}
      aria-label="The field"
    >
      <Backdrop id={backdrop} />
      {head}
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
        {children}
      </div>
    </section>
  );
}

const unnamed = (tag: FieldTag): ShortName => ({ label: tag.name, mark: tag.name.charAt(0) });

/** The plan screen's scene: tap a foe to read them, a teammate to measure from them. */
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
  const names = fightNames(view);
  const head = (
    <p className="scene-from">
      Distances from <b>{field.fromYou ? 'you' : field.fromName}</b>
    </p>
  );
  return (
    <Scene field={field} backdrop={backdrop} slot={slot} head={head}>
      {field.tags.map((t) => (
        <Tag
          key={t.id}
          tag={t}
          short={names.get(t.id) ?? unnamed(t)}
          pace={PACE_TAG[reads[t.id]?.pace ?? 'even']}
          tap={{
            picked: t.side === 'player' ? t.id === field.from : t.id === selected,
            hover: previewFor?.(t.id),
            onTap: () => {
              // A teammate tapped is read, and the distances are measured from them.
              if (t.side === 'player') setFrom(t.id);
              onSelect(t.id);
            },
          }}
        />
      ))}
    </Scene>
  );
}

/**
 * The watch screen's scene: the same field as a stage, whoever acts in the beat lit and whoever
 * they act on marked. It keeps the groups and drops the distance stamps (`docs/design/
 * engagement-groups-plan.md`, stage 5); nothing on it is tapped.
 */
export function FightStage({
  view,
  backdrop,
  slot,
  names,
  actorId,
  targetId,
  range,
  banner,
}: {
  readonly view: CombatView;
  readonly backdrop: BackdropId;
  readonly slot: TimeSlot;
  /** The fight's names, from the whole fight's view (the stage's is one beat's). */
  readonly names: FightNames;
  /** Who acts in the beat being shown, and on whom. */
  readonly actorId: string | null;
  readonly targetId: string | null;
  /** How far apart the fight stands as the beat leaves it (the groups are the round's start). */
  readonly range: RangeBand | null;
  /** Across the scene when the play stops for a big moment ("Coming at you"). */
  readonly banner: string | null;
}) {
  const field = useMemo(() => fightField(view), [view]);
  const head = (
    <>
      {range && (
        <p className="scene-from">
          Fighting at <b>{range}</b> range
        </p>
      )}
      {banner && <p className="scene-banner">{banner}</p>}
    </>
  );
  const role = (id: string): string | false =>
    (id === actorId && 'acting') || (id === targetId && 'struck');
  return (
    <Scene field={field} backdrop={backdrop} slot={slot} head={head}>
      {field.tags.map((t) => (
        <Tag key={t.id} tag={t} short={names.get(t.id) ?? unnamed(t)} marks={role(t.id)} />
      ))}
    </Scene>
  );
}
