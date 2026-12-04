import type { CombatEvent, ToldEvent } from '../../storyContract';
import { DAZED } from './statusNames';

/**
 * The fight's story folded into what its summary tells (`summary.ts`): how many rounds it has
 * run, who went down and in which round and exchange, and the swings against each fighter (a
 * daze, a smashed guard, a hit and how much it took). Folded from the events in order, never
 * from the fighters' state, and carried past the story's trimming (`cast.ts` folds what it lets
 * go), so a long fight is summed up from all of it.
 */

export type SwingKind = 'dazed' | 'broken' | 'hit';

/** A swing this many exchanges or fewer before a fall is what swung it (`summary.ts`). */
export const SWING_WINDOW = 3;

/** A swing against `on`, by `by`, in a round and exchange, and the harm it did. */
export interface Swing {
  readonly kind: SwingKind;
  readonly on: string;
  readonly by: string;
  readonly round: number;
  readonly exchange: number;
  readonly harm: number;
  /** The blow that put them down: never a turning point of its own. */
  readonly killing?: true;
}

export interface Fall {
  readonly who: string;
  readonly round: number;
  readonly exchange: number;
}

export interface Chronicle {
  /** Rounds opened so far. */
  readonly rounds: number;
  /** Exchanges opened so far (each opens with where everyone stands). */
  readonly exchanges: number;
  /** Health left by fighter, as the events have said it. */
  readonly left: Readonly<Record<string, number>>;
  /** Whose turn the last line was told in. */
  readonly actor?: string;
  readonly last?: CombatEvent['kind'];
  /** Who is dazed as the events stand. */
  readonly dazed: readonly string[];
  /** Hits since the last line, settled by it (a smashed guard says so on its line). */
  readonly pending: readonly Swing[];
  readonly falls: readonly Fall[];
  readonly swings: readonly Swing[];
}

export const NO_CHRONICLE: Chronicle = {
  rounds: 0,
  exchanges: 0,
  left: {},
  dazed: [],
  pending: [],
  falls: [],
  swings: [],
};

/** A hit's swing, from the harm the events say it did. */
function hit(c: Chronicle, e: Extract<CombatEvent, { kind: 'health' }>): Chronicle {
  const left = { ...c.left, [e.who]: e.to };
  const harm = (c.left[e.who] ?? e.to) - e.to;
  if (e.cause === 'raised') return { ...c, left, falls: c.falls.filter((f) => f.who !== e.who) };
  if (e.cause !== 'hit' || !e.by || harm <= 0) return { ...c, left };
  const at = { round: c.rounds, exchange: c.exchanges };
  const swing: Swing = { kind: 'hit', on: e.who, by: e.by, ...at, harm };
  // A daze counts what was done to them while it held.
  const swings = c.swings.map((s, i) =>
    s.kind === 'dazed' && s.on === e.who && c.dazed.includes(e.who) && isLastDaze(c, i)
      ? { ...s, harm: s.harm + harm }
      : s,
  );
  const killing = e.to <= 0 ? { killing: true as const } : {};
  return { ...c, left, swings, pending: [...c.pending, { ...swing, ...killing }] };
}

function isLastDaze(c: Chronicle, at: number): boolean {
  const on = c.swings[at]?.on;
  return !c.swings.some((s, i) => i > at && s.kind === 'dazed' && s.on === on);
}

/** A line settles the hits before it: a smashed guard on the line makes its hit a broken one. */
function told(c: Chronicle, e: ToldEvent): Chronicle {
  const broken = (e.reactions ?? []).filter((r) => r.reaction === 'guard-broken');
  const settled = c.pending.map((s): Swing => {
    const smashed = broken.some((r) => r.by === s.on && r.on === s.by);
    return smashed ? { ...s, kind: 'broken' } : s;
  });
  const actor = e.actor ?? c.actor;
  return {
    ...c,
    rounds: e.opensRound ? c.rounds + 1 : c.rounds,
    ...(actor ? { actor } : {}),
    pending: [],
    swings: [...c.swings, ...settled],
  };
}

function statuses(c: Chronicle, who: string, now: readonly string[]): Chronicle {
  const dazedNow = now.includes(DAZED);
  const was = c.dazed.includes(who);
  const dazed = dazedNow ? [...new Set([...c.dazed, who])] : c.dazed.filter((d) => d !== who);
  if (!dazedNow || was || !c.actor || c.actor === who) return { ...c, dazed };
  const at = { round: c.rounds, exchange: c.exchanges };
  const swing: Swing = { kind: 'dazed', on: who, by: c.actor, ...at, harm: 0 };
  return { ...c, dazed, swings: [...c.swings, swing] };
}

function folded(c: Chronicle, e: CombatEvent): Chronicle {
  switch (e.kind) {
    case 'stand': {
      const opens = c.last !== 'stand';
      const stood = { ...c, exchanges: opens ? c.exchanges + 1 : c.exchanges };
      return statuses(
        { ...stood, left: { ...c.left, [e.who]: e.pools.health ?? 0 } },
        e.who,
        e.statuses,
      );
    }
    case 'join':
      return { ...c, left: { ...c.left, [e.who]: e.pools.health ?? 0 } };
    case 'health':
      return hit(c, e);
    case 'status':
      return statuses(c, e.who, e.statuses);
    case 'fall': {
      const fall = { who: e.who, round: c.rounds, exchange: c.exchanges };
      return { ...c, falls: [...c.falls.filter((f) => f.who !== e.who), fall] };
    }
    case 'told':
      return told(c, e);
    case 'pools':
    case 'leave':
      return c;
  }
}

/**
 * The chronicle with the swings too old to have swung anything still to come let go, so what a
 * long fight keeps (saved mid-fight, sent to the worker each step) stays small.
 */
export function pruned(c: Chronicle): Chronicle {
  const from = c.exchanges - SWING_WINDOW;
  const swings = c.swings.filter((s) => s.exchange >= from);
  return swings.length === c.swings.length ? c : { ...c, swings };
}

/** The chronicle with the hits no line has settled yet counted as they are. */
export function settled(c: Chronicle): Chronicle {
  return c.pending.length === 0 ? c : { ...c, swings: [...c.swings, ...c.pending], pending: [] };
}

/** The chronicle once these events have happened. */
export function chronicled(
  events: readonly CombatEvent[],
  from: Chronicle = NO_CHRONICLE,
): Chronicle {
  return events.reduce((c, e) => ({ ...folded(c, e), last: e.kind }), from);
}
