import {
  RANGE_BANDS,
  RANGE_LABEL,
  type CombatantView,
  type CombatSide,
  type CombatView,
  type FieldLine,
  type RangeBand,
} from '@/systems/combat';

/**
 * The fight scene's field (`docs/design/fight-screen-plan.md`, "The parts"; engagement groups
 * stage 5): every fighter as a name tag placed on the ground, each group pressed together drawn as
 * one locked cluster in a ring at the middle, the rest standing apart on their own side, nearer the
 * middle the closer they stand to the foes. Under each fighter on the other side, a stamp gives
 * their distance from the fighter picked (you, unless a teammate is). Positions are shares of the
 * scene's ground, 0 to 100 across and down, so the screen only scales them.
 */

/** Where a fighter standing apart stands across, by their distance from the nearest foe. */
const APART_X: Readonly<Record<RangeBand, number>> = { close: 30, mid: 20, far: 8 };
/** Those apart keep at least this far out from a group's outermost column, the far further. */
const CLEAR_OF_GROUPS = 14;
const FAR_BEYOND = 8;
/** No one stands nearer the scene's edge than this, so a name plate centred there still fits. */
const EDGE = 13;
/** The middle, where groups stand, and how far either side of it each side's members stand. */
const MIDDLE_X = 50;
const GROUP_HALF_WIDTH = 8;
/** A side with more than one in a group stands in columns outward from the middle, this apart. */
const COLUMN_STEP = 13;
/** A group this tall (a share of the ground) or taller stands its sides two deep. */
const TWO_DEEP = 50;
/** How far above and below the group's middle its two rows stand. */
const ROW_OFFSET = 17;
/** The room the ring drawn round a group leaves beside and above and below its members. */
const RING_SIDE = 9;
const RING_MARGIN = 14;
/** The ground's band from top to bottom where fighters stand. */
const TOP = 14;
const BOTTOM = 86;
/** The ring's "Locked" stamp sits on its top edge, this share of the ring's width left of middle. */
const STAMP_LEFT = 0.45;

export interface FieldTag {
  readonly id: string;
  readonly name: string;
  readonly side: CombatSide;
  readonly x: number;
  readonly y: number;
  readonly down: boolean;
  readonly hidden: boolean;
  /** In a group: locked in close quarters. */
  readonly locked: boolean;
  /** Standing in their side's back row, for engines with formations. */
  readonly backRow: boolean;
  /** Their distance from the fighter picked, for those on the other side still standing. */
  readonly distance?: RangeBand;
  /** That distance in a word ("Close"), for the stamp. */
  readonly distanceWord?: string;
}

export interface FieldRing {
  readonly ids: readonly string[];
  readonly cx: number;
  readonly cy: number;
  readonly rx: number;
  readonly ry: number;
  /** Where its "Locked" stamp sits. */
  readonly stampX: number;
  readonly stampY: number;
}

/** A line between two tags: an open shot, a hold-off kept ready, someone closing in. */
export interface FieldMark {
  readonly kind: FieldLine['kind'];
  /** Whose: the side of the one it starts from. */
  readonly side: CombatSide;
  readonly x1: number;
  readonly y1: number;
  readonly x2: number;
  readonly y2: number;
}

export interface FightField {
  /** Whom the distances are from. */
  readonly from: string;
  readonly fromName: string;
  /** Whether that is you, the first on your side. */
  readonly fromYou: boolean;
  readonly tags: readonly FieldTag[];
  readonly rings: readonly FieldRing[];
  readonly marks: readonly FieldMark[];
}

type Distance = (a: string, b: string) => RangeBand | undefined;

/** How far two fighters stand, as the view says it: by pair, else by the old single distance. */
function distanceIn(view: CombatView): Distance {
  const pairs = new Map(
    (view.spacing?.pairs ?? []).flatMap((p) => [
      [`${p.a}|${p.b}`, p.band],
      [`${p.b}|${p.a}`, p.band],
    ]),
  );
  const byId = new Map(view.combatants.map((c) => [c.id, c]));
  return (a, b) => {
    const paired = pairs.get(`${a}|${b}`);
    if (paired) return paired;
    // An engine without pairs says each foe's distance from you alone.
    const foe = [byId.get(a), byId.get(b)].find((c) => c?.side === 'enemy');
    return foe?.distance ?? view.range;
  };
}

/** Evenly down the ground, `count` places centred on `centre`, `step` apart at most. */
function spreadDown(count: number, centre: number, step: number): number[] {
  return Array.from({ length: count }, (_, i) => centre + (i - (count - 1) / 2) * step);
}

interface Placed {
  readonly x: number;
  readonly y: number;
}

/** One side of a group: rows of at most two, in columns going outward from the middle. */
function placeSide(
  ids: readonly string[],
  side: CombatSide,
  cy: number,
  rows: number,
): [string, Placed][] {
  const outward = side === 'player' ? -1 : 1;
  return ids.map((id, i) => {
    const column = Math.floor(i / rows);
    const inColumn = Math.min(rows, ids.length - column * rows);
    const row = i % rows;
    const y = inColumn > 1 ? cy + (row === 0 ? -ROW_OFFSET : ROW_OFFSET) : cy;
    const x = MIDDLE_X + outward * (GROUP_HALF_WIDTH + COLUMN_STEP * column);
    return [id, { x, y }];
  });
}

/** Each group's members, your side left of the middle and theirs right, and its ring. */
function placeGroups(groups: readonly (readonly string[])[], sideOf: (id: string) => CombatSide) {
  const places = new Map<string, Placed>();
  const height = (BOTTOM - TOP) / Math.max(1, groups.length);
  const rows = height >= TWO_DEEP ? 2 : 1;
  const rings = groups.map((ids, k) => {
    const cy = TOP + height * (k + 0.5);
    for (const side of ['player', 'enemy'] as const) {
      const mine = ids.filter((id) => sideOf(id) === side);
      for (const [id, at] of placeSide(mine, side, cy, rows)) places.set(id, at);
    }
    const at = ids.map((id) => places.get(id) ?? { x: MIDDLE_X, y: cy });
    const wide = Math.max(...at.map((p) => Math.abs(p.x - MIDDLE_X)));
    const tall = Math.max(...at.map((p) => Math.abs(p.y - cy)));
    // A ring stays within its own band, so rings of a crowded field never overlap.
    const [rx, ry] = [wide + RING_SIDE, Math.min(tall + RING_MARGIN, height / 2)];
    return { ids, cx: MIDDLE_X, cy, rx, ry, stampX: MIDDLE_X - rx * STAMP_LEFT, stampY: cy - ry };
  });
  return { places, rings };
}

/** The nearest any foe stands to this fighter. */
function nearestFoe(c: CombatantView, view: CombatView, distance: Distance): RangeBand {
  const bands = view.combatants
    .filter((o) => o.side !== c.side && o.health > 0)
    .map((o) => distance(c.id, o.id) ?? 'mid');
  return RANGE_BANDS.find((b) => bands.includes(b)) ?? view.range ?? 'mid';
}

/** Those standing apart, down their own side, nearer the middle the closer they stand. */
function placeApart(
  apart: readonly CombatantView[],
  view: CombatView,
  { distance, groupReach }: { readonly distance: Distance; readonly groupReach: number },
): Map<string, Placed> {
  const places = new Map<string, Placed>();
  for (const side of ['player', 'enemy'] as const) {
    const mine = apart.filter((c) => c.side === side);
    const ys = spreadDown(
      mine.length,
      (TOP + BOTTOM) / 2,
      (BOTTOM - TOP) / Math.max(1, mine.length),
    );
    mine.forEach((c, i) => {
      const band = nearestFoe(c, view, distance);
      const clear =
        groupReach > 0 ? groupReach + CLEAR_OF_GROUPS + (band === 'far' ? FAR_BEYOND : 0) : 0;
      const out = Math.min(MIDDLE_X - EDGE, Math.max(MIDDLE_X - APART_X[band], clear));
      places.set(c.id, { x: MIDDLE_X + (side === 'player' ? -out : out), y: ys[i] ?? 50 });
    });
  }
  return places;
}

/** The field as it stands, with distances from `fromId` (you, when it names no one of yours). */
export function fightField(view: CombatView, fromId?: string): FightField {
  const ours = view.combatants.filter((c) => c.side === 'player');
  // A teammate who has fallen has no distances left to measure from: back to you.
  const from = ours.find((c) => c.id === fromId && c.health > 0) ?? ours[0];
  const distance = distanceIn(view);
  const sides = new Map(view.combatants.map((c) => [c.id, c.side]));
  const sideOf = (id: string): CombatSide => sides.get(id) ?? 'enemy';
  const groups = (view.spacing?.groups ?? []).filter((g) => g.length > 1);
  const grouped = new Set(groups.flat());
  const { places, rings } = placeGroups(groups, sideOf);
  // How far out from the middle the groups reach, so those apart stand clear of them.
  const groupReach = Math.max(0, ...[...places.values()].map((p) => Math.abs(p.x - MIDDLE_X)));
  const apart = placeApart(
    view.combatants.filter((c) => !grouped.has(c.id)),
    view,
    { distance, groupReach },
  );
  const tags = view.combatants.map((c): FieldTag => {
    const at = places.get(c.id) ?? apart.get(c.id) ?? { x: 50, y: 50 };
    const across = from && c.side !== from.side && c.health > 0;
    const band = across ? distance(from.id, c.id) : undefined;
    return {
      id: c.id,
      name: c.name,
      side: c.side,
      ...at,
      down: c.health <= 0,
      hidden: c.targetable === false,
      locked: grouped.has(c.id),
      backRow: c.row === 'back',
      ...(band ? { distance: band, distanceWord: RANGE_LABEL[band] } : {}),
    };
  });
  const at = new Map(tags.map((t) => [t.id, t]));
  const marks = (view.spacing?.lines ?? []).flatMap((l): FieldMark[] => {
    const [a, b] = [at.get(l.from), at.get(l.to)];
    return a && b ? [{ kind: l.kind, side: a.side, x1: a.x, y1: a.y, x2: b.x, y2: b.y }] : [];
  });
  return {
    from: from?.id ?? '',
    fromName: from?.name ?? '',
    fromYou: from !== undefined && from === ours[0],
    tags,
    rings,
    marks,
  };
}
