import { numberWord, ordinalWord } from '@/core';

import type { CombatResult } from '../../contract';
import { alive } from '../../rules/body';
import { tell } from '../../rules/telling';
import { plainText } from '../../rules/narration';
import {
  chronicled,
  NO_CHRONICLE,
  settled,
  SWING_WINDOW,
  type Chronicle,
  type Swing,
} from './chronicle';
import { HEAVY_BELOW } from './hitVoice';
import { playerOf, type PlanFighter, type PlanState } from './state';

/**
 * A fight in a sentence or two, for its result card: how long it lasted (for a fight you lost,
 * until you went down: a bout fought to the last goes on without you), and then its turning point
 * when it had one (the biggest swing against the one who decided it shortly before they went
 * down: a daze, a smashed guard or a crushing hit, never the blow that put them down), or the
 * first of several to fall, else who went down and who was left standing. Read from the fight's
 * story (`chronicle.ts` folds its events), never from its dice or the words, and in words:
 * story text carries no numbers.
 */

function roundsWords(rounds: number): string {
  return rounds <= 1 ? 'a single round' : `${numberWord(rounds)} rounds`;
}

const OPENINGS: Readonly<Record<CombatResult, string>> = {
  victory: '{a} won in {rounds}.',
  defeat: '{a} lasted {rounds} before going down.',
  escaped: '{a} got away after {rounds}.',
  stalemate: '{a} fought {rounds} to a standstill.',
};

/** What the summary reads: the fighters at the end, and the story folded. */
interface Told {
  readonly fighters: readonly PlanFighter[];
  readonly story: Chronicle;
  readonly maxHealth: (id: string) => number;
  /**
   * The story's start was let go before the chronicle was kept (a save from before it): which
   * round anything happened in can't be told, so the card says none.
   */
  readonly partial: boolean;
}

const fallOf = (told: Told, who: string) => told.story.falls.find((f) => f.who === who);

/** In the order they went down. */
function fallen(told: Told, fighters: readonly PlanFighter[]): PlanFighter[] {
  const order = (f: PlanFighter) => told.story.falls.findIndex((x) => x.who === f.id);
  const at = (f: PlanFighter) => (order(f) < 0 ? Infinity : order(f));
  return fighters.filter((f) => !alive(f)).sort((a, b) => at(a) - at(b));
}

/** Who on the other side went down, and how: the turning points of a won fight. */
function foesFell(told: Told, foes: readonly PlanFighter[]): string | null {
  const down = fallen(told, foes);
  const [first] = down;
  const last = down.at(-1);
  if (!first || !last) return null;
  if (down.length === 1) {
    const round = told.partial ? undefined : fallOf(told, first.id)?.round;
    const when = round ? ` in the ${ordinalWord(round)} round` : '';
    return tell(`{t} went down${when}.`, { t: first });
  }
  return tell('{l} was the last of them to go down.', { l: last });
}

/** Who on the other side was still on their feet when it ended. */
function stillStanding(foes: readonly PlanFighter[]): string | null {
  const standing = foes.filter(alive);
  return standing.length > 0 ? tell('{s} {s.was} still standing.', { s: standing }) : null;
}

/** Teammates who went down along the way. */
function alliesDown(told: Told): string | null {
  const down = fallen(
    told,
    told.fighters.filter((f) => f.side === 'player' && !f.isPlayer),
  );
  return down.length > 0 ? tell('{d} went down along the way.', { d: down }) : null;
}

const SWUNG: Readonly<Record<Swing['kind'], string>> = {
  dazed: '{b} dazed {t} in the {when} round, and {t.they} never found {t.their} feet again.',
  broken: '{b} smashed through {t.poss} guard in the {when} round, and it was over soon after.',
  hit: '{b} hit {t} hard in the {when} round, and {t.they} never came back from it.',
};

/** Whether a swing counts: a daze or a smashed guard always, a hit only a crushing one. */
function counts(told: Told, s: Swing): boolean {
  return s.kind !== 'hit' || s.harm >= told.maxHealth(s.on) * HEAVY_BELOW;
}

/** What swung the fall of the one who decided it: the biggest swing just before, by a foe. */
function swungBy(told: Told, decider: PlanFighter): string | null {
  const fell = fallOf(told, decider.id);
  if (!fell) return null;
  const foeIds = new Set(told.fighters.filter((f) => f.side !== decider.side).map((f) => f.id));
  const swings = told.story.swings.filter(
    (s) =>
      s.on === decider.id &&
      !s.killing &&
      foeIds.has(s.by) &&
      s.exchange <= fell.exchange &&
      fell.exchange - s.exchange <= SWING_WINDOW &&
      counts(told, s),
  );
  // The biggest; between equals, the latest.
  const biggest = swings.reduce<Swing | null>(
    (best, s) => (best === null || s.harm >= best.harm ? s : best),
    null,
  );
  const by = biggest && told.fighters.find((f) => f.id === biggest.by);
  if (!biggest || !by) return null;
  return tell(SWUNG[biggest.kind], { b: by, t: decider, when: ordinalWord(biggest.round) });
}

/** The first of several to go down, when the rest of their side didn't last long after. */
function firstToFall(told: Told, down: readonly PlanFighter[], foes: boolean): string | null {
  const [first, ...rest] = down;
  const firstRound = first ? fallOf(told, first.id)?.round : undefined;
  const lastRound = down.at(-1) ? fallOf(told, down.at(-1)?.id ?? '')?.round : undefined;
  // Within one round, everyone went down together; there was no turn to speak of.
  if (!first || !firstRound || !lastRound || firstRound >= lastRound) return null;
  const when = ordinalWord(firstRound);
  const restTold = rest.length === 1 ? '{r} didn’t last long' : 'the rest didn’t last long';
  const line = foes
    ? `Once {f} went down in the {when} round, ${restTold}.`
    : 'Once {f} went down in the {when} round, it turned against {a}.';
  return tell(line, { f: first, r: rest, when, a: rest.at(-1) ?? first });
}

/** The fight's turning point, when it had one. */
function turningPoint(told: Told, result: CombatResult): string | null {
  const player = playerOf(told);
  if (result === 'escaped' || result === 'stalemate' || told.partial) return null;
  const won = result === 'victory';
  const losers = fallen(
    told,
    told.fighters.filter((f) => f.side === (won ? 'enemy' : 'player')),
  );
  const decider = won ? losers.at(-1) : player;
  if (!decider) return null;
  // The player falls last on their side's list only if they did; allies after them don't count.
  const order = (f: PlanFighter) => losers.indexOf(f);
  const before = won ? losers : losers.filter((f) => f !== player && order(f) < order(player));
  return swungBy(told, decider) ?? firstToFall(told, won ? losers : [...before, player], won);
}

/** How long the fight lasted as the card tells it: until you went down, if you lost. */
function roundsLasted(told: Told, state: PlanState, result: CombatResult): number {
  const fell = result === 'defeat' && !told.partial ? fallOf(told, playerOf(told).id) : undefined;
  return fell?.round ?? state.bout;
}

/** The fight as its result card tells it. */
export function fightSummary(state: PlanState, result: CombatResult): string {
  const story = settled(chronicled(state.story, state.chronicle ?? NO_CHRONICLE));
  const cast = state.cast ?? [];
  const maxHealth = (id: string) =>
    (state.fighters.find((f) => f.id === id) ?? cast.find((c) => c.id === id))?.maxHealth ?? 1;
  const partial = (state.storyDropped ?? 0) > 0 && state.chronicle === undefined;
  const told: Told = { fighters: state.fighters, story, maxHealth, partial };
  const foes = state.fighters.filter((f) => f.side === 'enemy');
  const rounds = roundsWords(roundsLasted(told, state, result));
  const opening = tell(OPENINGS[result], { a: playerOf(told), rounds });
  const turning = turningPoint(told, result);
  const sentences = turning
    ? [opening, turning]
    : [
        opening,
        result === 'victory' ? foesFell(told, foes) : stillStanding(foes),
        alliesDown(told),
      ];
  return sentences.flatMap((s) => (s === null ? [] : [plainText(s)])).join(' ');
}
