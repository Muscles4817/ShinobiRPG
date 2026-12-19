import type { DefenceWarning, SenseiLens } from '@/content';
import type { Aptitude, StatId, Stats } from '@/systems/stats';

/**
 * A sensei's lens, as it picks among stats that would close a gap: whose stats and talent it
 * looks at (you, or a genin your sensei steers) and what each lens looks for. It reads only the
 * trainee it is given, so a genin's growth can ask it day by day (`people/goal.ts`). The layers
 * of defence are the fight's own (`rules/defence.ts`): evasion from speed and perception, guard
 * and counter from taijutsu and strength, will against illusions, and toughness from stamina.
 */

export const DEFENCE_LAYERS = ['evasion', 'guard', 'will', 'toughness'] as const;
export type DefenceLayer = (typeof DEFENCE_LAYERS)[number] & DefenceWarning;

export const LAYER_STATS: Readonly<Record<DefenceLayer, readonly StatId[]>> = {
  evasion: ['speed', 'perception'],
  guard: ['taijutsu', 'strength'],
  will: ['willpower'],
  toughness: ['stamina'],
};

/** Stats a team leans on beyond fighting: who reads the trail, mends, plans and keeps up. */
export const TEAM_STATS: readonly StatId[] = [
  'perception',
  'chakraControl',
  'intellect',
  'speed',
  'willpower',
];

function mean(stats: Stats, ids: readonly StatId[]): number {
  return ids.reduce((sum, id) => sum + stats[id], 0) / Math.max(1, ids.length);
}

/** The layer of your defence that is thinnest. */
export function weakestLayer(stats: Stats): DefenceLayer {
  return DEFENCE_LAYERS.reduce((low, layer) =>
    mean(stats, LAYER_STATS[layer]) < mean(stats, LAYER_STATS[low]) ? layer : low,
  );
}

/** Who a lens looks at: you, or a genin your sensei steers. */
export interface Trainee {
  readonly stats: Stats;
  readonly aptitude: Aptitude;
  /** A stat they know they will never grow: no sensei sets work in it. */
  readonly hopeless: (stat: StatId) => boolean;
  /** The best anyone on their team has in a stat; their own, when no team is read. */
  readonly teamBest?: ((stat: StatId) => number) | undefined;
}

/** The first of `ids` with the lowest score, or the highest when `highest`. */
function pickBy(ids: readonly StatId[], score: (id: StatId) => number, highest = false) {
  const better = (a: number, b: number) => (highest ? a > b : a < b);
  return ids.reduce<StatId | null>(
    (pick, id) => (pick && !better(score(id), score(pick)) ? pick : id),
    null,
  );
}

/**
 * Which of `candidates` a sensei's lens would set: the weakest, the one in your thinnest
 * defence, the one your team lacks, the talent you haven't made anything of, or none for a
 * sensei who builds on what you have (the caller falls back to your best art or the gap's
 * nearest skill). The candidates are the skills that would close a rounded gap, or everything
 * the lens may look at once you are ready (`read.ts`); a lens's own stats keep their order.
 */
export function lensPick(
  trainee: Trainee,
  lens: SenseiLens,
  candidates: readonly StatId[],
): StatId | null {
  const open = (ids: readonly StatId[]) =>
    ids.filter((id) => candidates.includes(id) && !trainee.hopeless(id));
  const own = (id: StatId) => trainee.stats[id];
  switch (lens) {
    case 'weakest-stat':
      return pickBy(open(candidates), own);
    case 'weakest-defence':
      return pickBy(open(LAYER_STATS[weakestLayer(trainee.stats)]), own);
    case 'specialty':
      return null;
    case 'team-gap':
      return pickBy(open(TEAM_STATS), trainee.teamBest ?? own);
    case 'hidden-talent':
      return pickBy(
        open(candidates).filter((id) => trainee.aptitude[id] > 1),
        (id) => trainee.aptitude[id],
        true,
      );
  }
}
