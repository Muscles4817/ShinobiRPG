import type { RangeBand } from '../../contract';
import { alive } from '../../rules/body';
import { nearestBand } from '../../rules/range';
import {
  distanceBetween,
  pairKey,
  spacingOf,
  type FieldSpacing,
  type PairMove,
  type Spacing,
} from './distance';
import type { Distances, PlanFighter } from './state';

/**
 * Engagement groups (`docs/design/engagement-groups-plan.md`): everyone, from both sides,
 * fighting in one patch of ground. A group is read from the distances, never kept beside them:
 * fighters still standing, joined by pairs of foes standing close. Every move is made through
 * `withMoves`, which keeps the distances true to one place: inside a group every pair of foes is
 * close; a fighter outside it stands at one distance from everyone in it; a group holds at most
 * `GROUP_CAP` fighters a side, and one who steps in on a full side lands beside it, at mid.
 */

/** The most fighters of one side a group holds. */
export const GROUP_CAP = 3;

/** Where someone who leaves a group, or finds it full, stands from it. */
const BESIDE: RangeBand = 'mid';

/** The ids in one group, both sides, in the order the fight names them. */
export type Group = readonly string[];

/** Whom a fighter stands for: a shadow clone, its maker (`shadows.ts`); anyone else, themself. */
export function standsFor(f: Pick<PlanFighter, 'id' | 'shadowOf'>): string {
  return f.shadowOf ?? f.id;
}

/** Shadow clones crowd round their maker and take no place of their own (`shadows.ts`). */
export function takesPlace(f: Pick<PlanFighter, 'shadowOf'>): boolean {
  return f.shadowOf === undefined;
}

/** The groups as the fight stands: foes standing close, joined into one patch each. */
export function groupsOf(spacing: FieldSpacing): Group[] {
  const unvisited = new Set(spacing.fighters.filter(alive));
  const groups: Group[] = [];
  for (const start of spacing.fighters) {
    if (!unvisited.delete(start)) continue;
    const found = closeTo(spacing, start, unvisited);
    // In the order the fight names them.
    if (found.size > 1) groups.push(spacing.fighters.filter((f) => found.has(f)).map((f) => f.id));
  }
  return groups;
}

/** Everyone joined to `start` by close pairs of foes, taken out of `unvisited` as found. */
function closeTo(
  spacing: FieldSpacing,
  start: PlanFighter,
  unvisited: Set<PlanFighter>,
): Set<PlanFighter> {
  const found = new Set([start]);
  for (const at of found) {
    const near = [...unvisited].filter(
      (f) => f.side !== at.side && distanceBetween(spacing, at.id, f.id) === 'close',
    );
    for (const f of near) {
      unvisited.delete(f);
      found.add(f);
    }
  }
  return found;
}

/**
 * The working ground while moves settle: each pair's distance and the groups, changed in
 * place as each move is made, then handed back as the new distances.
 */
class Ground {
  readonly pairs: Record<string, RangeBand>;
  readonly groups: string[][];
  private readonly range: RangeBand;
  private readonly fighters: ReadonlyMap<string, PlanFighter>;

  constructor(spacing: FieldSpacing, groups: readonly Group[]) {
    this.pairs = { ...spacing.distances };
    this.range = spacing.range;
    this.fighters = new Map(spacing.fighters.map((f) => [f.id, f]));
    this.groups = groups.map((g) => [...g]);
  }

  at(a: string, b: string): RangeBand {
    return distanceBetween({ range: this.range, distances: this.pairs }, a, b);
  }

  put(a: string, b: string, to: RangeBand): void {
    this.pairs[pairKey(a, b)] = to;
  }

  standing(id: string): boolean {
    const f = this.fighters.get(id);
    return f !== undefined && alive(f);
  }

  sideOf(id: string): PlanFighter['side'] | undefined {
    return this.fighters.get(id)?.side;
  }

  groupWith(id: string): string[] | undefined {
    return this.groups.find((g) => g.includes(id));
  }

  /** Everyone in `group` on the other side from `id`. */
  foesIn(group: readonly string[], id: string): string[] {
    const side = this.sideOf(id);
    return group.filter((m) => this.sideOf(m) !== side);
  }

  /** How many of `id`'s side in `group` take a place there. */
  private placed(group: readonly string[], id: string): number {
    const side = this.sideOf(id);
    return group.filter((m) => {
      const f = this.fighters.get(m);
      return f !== undefined && f.side === side && takesPlace(f);
    }).length;
  }

  /** Whether `id` has a place on their side of `group`. */
  hasRoom(group: readonly string[], id: string): boolean {
    const f = this.fighters.get(id);
    return f === undefined || !takesPlace(f) || this.placed(group, id) < GROUP_CAP;
  }

  /** `id` comes up on `group`: into it if their side has room, else beside it at mid. */
  admit(group: string[], id: string): void {
    if (this.hasRoom(group, id)) {
      this.join(group, id);
    } else {
      for (const foe of this.foesIn(group, id)) this.put(id, foe, BESIDE);
    }
  }

  /**
   * `id` comes into `group`: close to every foe in it, and from everyone outside it where the
   * group stands (as a teammate already in it does).
   */
  private join(group: string[], id: string): void {
    const side = this.sideOf(id);
    const mate = group.find((m) => m !== id && this.sideOf(m) === side);
    group.push(id);
    for (const foe of this.foesIn(group, id)) this.put(id, foe, 'close');
    if (mate === undefined) return;
    for (const [other, f] of this.fighters) {
      if (f.side !== side && !group.includes(other)) this.put(id, other, this.at(mate, other));
    }
  }

  /** `id` steps out of their group to `to` from everyone in it; a group of one side ends. */
  leave(group: string[], id: string, to: RangeBand): void {
    group.splice(group.indexOf(id), 1);
    for (const foe of this.foesIn(group, id)) this.put(id, foe, to);
    if (new Set(group.map((m) => this.sideOf(m))).size < 2) {
      this.groups.splice(this.groups.indexOf(group), 1);
    }
  }

  /** Whether every group is within its cap. */
  capped(): boolean {
    return this.groups.every((g) => g.every((id) => this.placed(g, id) <= GROUP_CAP));
  }
}

/** A mover comes close to `from`: into `from`'s group, else a new one with them. */
function closeIn(ground: Ground, mover: string, from: string): void {
  const theirs = ground.groupWith(from);
  const own = ground.groupWith(mover);
  if (theirs && theirs === own) return;
  if (theirs && own) {
    merge(ground, { own, theirs }, mover);
    return;
  }
  if (theirs) {
    ground.admit(theirs, mover);
    return;
  }
  // Earlier in the same move the mover joined a group (going in through a front row): the
  // one they come close to there is brought into it with them.
  if (own) {
    ground.admit(own, from);
    return;
  }
  ground.put(mover, from, 'close');
  ground.groups.push([mover, from]);
}

/**
 * A mover who formed a group earlier in this move (going in on a back-row foe) comes close to
 * another, the front row in the way: the two are one patch now, as far as each side has room.
 * With no room for the mover, they stay where they are and stand beside the other group.
 */
function merge(
  ground: Ground,
  { own, theirs }: { own: string[]; theirs: string[] },
  mover: string,
): void {
  if (!ground.hasRoom(theirs, mover)) {
    ground.admit(theirs, mover);
    return;
  }
  ground.groups.splice(ground.groups.indexOf(own), 1);
  for (const id of [mover, ...own.filter((m) => m !== mover)]) ground.admit(theirs, id);
}

/** A mover goes to `to` from `from`, and so from everyone on `from`'s side of their group. */
function standOff(ground: Ground, { mover, from, to }: PairMove): void {
  ground.put(mover, from, to);
  const theirs = ground.groupWith(from);
  if (!theirs || theirs.includes(mover)) return;
  const side = ground.sideOf(from);
  for (const m of theirs) if (ground.sideOf(m) === side) ground.put(mover, m, to);
}

/** The moves of one mover, made in order, after they have left any group they were in. */
function moveOne(ground: Ground, mover: string, moves: readonly PairMove[]): void {
  const own = ground.groupWith(mover);
  const real: PairMove[] = [];
  for (const move of moves) {
    // The fallen are in no group: their pairs are only put where the move says.
    if (!ground.standing(move.mover) || !ground.standing(move.from)) {
      ground.put(move.mover, move.from, move.to);
    } else if (move.to !== 'close' || !own?.includes(move.from)) {
      real.push(move);
    }
  }
  if (real.length === 0) return;
  if (own) {
    const back = real.find((m) => own.includes(m.from));
    ground.leave(own, mover, back?.to ?? BESIDE);
  }
  for (const move of real) {
    if (move.to === 'close') closeIn(ground, mover, move.from);
    else standOff(ground, move);
  }
}

/**
 * The pairs' distances once these moves are made, kept true to the groups. A mover in a group
 * leaves it, going back as far as their move takes them from it, else to mid; one who comes
 * close joins the group there if their side has room.
 */
export function withMoves(spacing: FieldSpacing, moves: readonly PairMove[]): Distances {
  if (moves.length === 0) return spacing.distances ?? {};
  const ground = new Ground(spacing, groupsOf(spacing));
  const byMover = new Map<string, PairMove[]>();
  for (const move of moves) byMover.set(move.mover, [...(byMover.get(move.mover) ?? []), move]);
  for (const [mover, own] of byMover) moveOne(ground, mover, own);
  return ground.pairs;
}

/**
 * The first move that meant to bring its mover close and didn't, for a group's side being full:
 * told as such, never as the move it meant to be.
 */
export function shutOut(moves: readonly PairMove[], after: Spacing): PairMove | undefined {
  return moves.find((m) => m.to === 'close' && distanceBetween(after, m.mover, m.from) !== 'close');
}

/** What is told of someone the press round a group kept out (`shutOut`). */
export const SHUT_OUT = '{a} {a.is} left at the edge of the press, with no room to get closer.';

/**
 * Bodies that join the fight beside another (a summons by its caller, shadow clones by their
 * maker) stand from every foe where they stand, and in their group if it has room for them.
 * `spacing.fighters` already holds the bodies joining. While every pair stands at a distance
 * short of close, there are no groups and nothing to keep.
 */
export function joinedBeside(
  spacing: FieldSpacing,
  joinerIds: readonly string[],
  beside: PlanFighter,
): Pick<Spacing, 'distances'> {
  if (!spacing.distances) return spacing.range === 'close' ? regrouped(spacing) : {};
  const foes = spacing.fighters.filter((f) => f.side !== beside.side);
  const moves = joinerIds.flatMap((mover) =>
    foes.map((foe) => ({ mover, from: foe.id, to: distanceBetween(spacing, beside.id, foe.id) })),
  );
  return { distances: withMoves(spacing, moves) };
}

/**
 * A fight's groups rebuilt from the pairs standing close, capped per side: for a fight that
 * opens up close with more than three a side, and for one saved before groups (whose pairs may
 * not agree). A fight already true to its groups is handed back as it was.
 */
export function regrouped(spacing: FieldSpacing): Pick<Spacing, 'distances'> {
  if (!spacing.distances && spacing.range !== 'close') return {};
  const found = groupsOf(spacing);
  const ground = new Ground(spacing, found);
  if (ground.capped() && found.every((g) => whole(ground, spacing, g))) return spacingOf(spacing);
  const rebuilt = new Ground(spacing, []);
  for (const group of found) gather(rebuilt, group);
  for (const group of rebuilt.groups) evenOut(rebuilt, spacing, group);
  return { distances: rebuilt.pairs };
}

/** Every pair of foes in the group close, and everyone outside it one distance from it. */
function whole(ground: Ground, spacing: FieldSpacing, group: Group): boolean {
  return spacing.fighters.filter(alive).every((f) => {
    const bands = ground.foesIn(group, f.id).map((m) => ground.at(f.id, m));
    if (group.includes(f.id)) return bands.every((b) => b === 'close');
    return bands.every((b) => b === bands[0]);
  });
}

/** One patch of close pairs made a group again: in order, while each side has room. */
function gather(ground: Ground, found: Group): void {
  const [first, ...rest] = found;
  const foe = rest.find((id) => ground.sideOf(id) !== ground.sideOf(first ?? ''));
  if (first === undefined || foe === undefined) return;
  closeIn(ground, first, foe);
  const group = ground.groupWith(first);
  for (const id of rest) if (group && id !== foe) ground.admit(group, id);
}

/** Everyone outside a group put at one distance from it: the nearest they stood, short of close. */
function evenOut(ground: Ground, spacing: FieldSpacing, group: readonly string[]): void {
  for (const o of spacing.fighters) {
    if (group.includes(o.id)) continue;
    const foes = ground.foesIn(group, o.id);
    const near = nearestBand(foes.map((m) => ground.at(o.id, m)));
    const to = near === 'close' ? BESIDE : near;
    for (const m of foes) ground.put(o.id, m, to);
  }
}
