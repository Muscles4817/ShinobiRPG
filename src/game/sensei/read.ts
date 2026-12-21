import type { SenseiLens } from '@/content';
import { capitalise } from '@/core';
import { STAT_IDS, STAT_INFO, type StatId } from '@/systems/stats';

import type { GameContext } from '../context';
import { findPerson } from '../people/cast';
import { personStats } from '../people/progress';
import type { Character, GameState } from '../state';
import { lensPick, weakestLayer, type DefenceLayer, type Trainee } from './lens';
import { bestArt } from './state';

/**
 * What your sensei sees when they look at you, in words (never numbers): the hole in your
 * defence that will get you killed, what beat you last, what you are good at, and the stat
 * their lens says you should work on next (the layers of defence, and a lens's pick among the
 * skills a rounded gap wants, are in `lens.ts`).
 */

/** The body and mind stats a sensei shores up (reserves grow with stamina, not drills). */
const FOUNDATION: readonly StatId[] = STAT_IDS.filter(
  (id) => STAT_INFO[id].group !== 'discipline' && id !== 'reserves',
);

/** A stat you know you will never grow: no sensei sets work in it. */
function hopeless(character: Character, stat: StatId): boolean {
  return character.aptitudeKnown[stat] !== 'unknown' && character.aptitude[stat] <= 0;
}

/** You, as a lens sees you, with your team's best in each stat (the work nobody does falls to you). */
export function traineeOf(state: GameState, ctx: GameContext): Trainee {
  const { character } = state;
  const mates = (state.people.team?.teammateIds ?? []).flatMap(
    (id) => findPerson(state, ctx, id) ?? [],
  );
  return {
    stats: character.stats,
    aptitude: character.aptitude,
    hopeless: (stat) => hopeless(character, stat),
    teamBest: (stat) =>
      Math.max(character.stats[stat], ...mates.map((p) => personStats(p, state)[stat])),
  };
}

/**
 * What each lens looks over once you are ready: body and mind for the weakest, any talent but
 * your best art for the hidden one, everything else for the rest (their own stats narrow it).
 */
function lensScope(lens: SenseiLens, best: StatId): readonly StatId[] {
  if (lens === 'weakest-stat') return FOUNDATION;
  if (lens === 'hidden-talent') return STAT_IDS.filter((id) => id !== best && id !== 'reserves');
  return STAT_IDS;
}

/** The stat a sensei's lens says you should work on; your best art when it finds nothing. */
export function lensStat(state: GameState, ctx: GameContext, lens: SenseiLens): StatId {
  const best = bestArt(state.character.stats);
  return lensPick(traineeOf(state, ctx), lens, lensScope(lens, best)) ?? best;
}

export interface SenseiRead {
  /** The thinnest layer of your defence: what will get you killed. */
  readonly layer: DefenceLayer;
  /** The same, as they'd say it on its own. */
  readonly danger: string;
  /** What beat you since the last lesson, and what would have helped. */
  readonly beaten: string | null;
  /** What you are good at: your best art. */
  readonly edge: StatId;
}

export function senseiRead(state: GameState, ctx: GameContext): SenseiRead {
  const { stats } = state.character;
  const layer = weakestLayer(stats);
  return {
    layer,
    danger: `${capitalise(ctx.content.senseiSpeech.coaching.dangers[layer])}.`,
    beaten: state.mentor.lastBeaten,
    edge: bestArt(stats),
  };
}
