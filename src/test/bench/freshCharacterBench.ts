import { ctx } from '@/test/gameFixtures';
import type { Discipline } from '@/systems/techniques';

import {
  against,
  classmate,
  classmateIds,
  contentBench,
  dRankFoeIds,
  foe,
  freshCharacter,
  mirror,
  type ContentReport,
} from './content';
import { benchTimeout } from './minds';

/**
 * THE CONTENT BENCH, one specialty at a time: a character fresh out of creation on their first
 * (default) plan, against an AI copy of themselves, the genin of their year and the foes of
 * D-rank jobs. The combat review found a fresh genin winning a few percent of these, one
 * technique deciding a fight before the plan could matter; these targets keep it from coming
 * back. Each specialty is a file of its own (`content<Specialty>.test.ts`, a few minutes of
 * fights each), so the cores share them; `contentBench.test.ts` checks every specialty has one,
 * and holds the year's average across them all.
 */

/**
 * A fresh character's plan against the same fighter on the foes' instincts: about even, the plan
 * a little ahead. (Measured over 1000 fights when the avoid roll landed, a plan won 0.46–0.68
 * by specialty; the old 0.65 ceiling passed only on a lucky 200-fight sample.)
 */
const MIRROR = { min: 0.4, max: 0.7 } as const;
const MIRROR_SEEDS = 1000;
/** Against the genin of their year, a fresh character wins this often on average… */
export const CLASSMATES_AVERAGE = 0.25;
/**
 * …measured over fewer fights than each specialty's own (`SEEDS`), since it takes them all: the
 * average sits well clear of the line (0.39 over a hundred seeds), and twenty land within a few
 * points of it (`contentBench.test.ts`).
 */
export const AVERAGE_SEEDS = 20;
/** …and no specialty wins less often than this. */
const CLASSMATES_FLOOR = 0.1;
/** Fights with classmates last two rounds or more: long enough for the plan to matter. */
const CLASSMATE_EXCHANGES = 8;
/** At most this share of fights sees a single hit take half the health. */
const HEAVY_HITS = 0.05;
/** Against D-rank foes, each specialty wins at least this share on average. */
const D_FOES_FLOOR = 0.35;
/**
 * Someone who doesn't use chakra (no more reserves than this) is an easy win one on one for any
 * graduate: a thug, a poacher, an archer. Their danger is numbers…
 */
const ORDINARY_CHAKRA = 10;
const ORDINARY_FLOOR = 0.9;
/** …so a gang of them is more than a graduate alone can take. */
const GANG = ['bandit-thug', 'bandit-thug', 'bandit-thug'] as const;
const GANG_CEILING = 0.3;
/** And the hardest D-rank foe is still a real fight for every specialty. */
const HARDEST_CEILING = 0.75;

const SEEDS = 100;
/**
 * A thousand fights take a while on a slow runner: about 50 seconds for the taijutsu mirror on a
 * fast machine, and past a minute on CI's; the genin of the year are as many again.
 */
const TIMEOUT_MS = benchTimeout(180_000);

/** The mean of one measure over reports. */
export function average(reports: readonly ContentReport[], of: (r: ContentReport) => number) {
  return reports.reduce((sum, r) => sum + of(r), 0) / reports.length;
}

/** Fought once, when a test first asks: the work is a test's, never the file's import. */
function once<T>(fight: () => T): () => T {
  let kept: { value: T } | undefined;
  return () => (kept ??= { value: fight() }).value;
}

/** The content bench's tests for one specialty. */
export function freshCharacterChecks(specialty: Discipline): void {
  const state = once(() => freshCharacter(specialty));
  const classmates = once(() =>
    classmateIds(state()).map((id) =>
      contentBench(against(state(), classmate(state(), id)), SEEDS),
    ),
  );
  const foes = once(() =>
    dRankFoeIds().map((id) => ({ id, ...contentBench(against(state(), foe(id)), SEEDS) })),
  );

  it(
    'and an AI copy each win about half',
    () => {
      const report = contentBench(mirror(state()), MIRROR_SEEDS);
      expect(report.winRate).toBeGreaterThanOrEqual(MIRROR.min);
      expect(report.winRate).toBeLessThanOrEqual(MIRROR.max);
    },
    TIMEOUT_MS,
  );

  it(
    'holds their own against the genin of their year',
    () => {
      expect(average(classmates(), (r) => r.winRate)).toBeGreaterThanOrEqual(CLASSMATES_FLOOR);
    },
    TIMEOUT_MS,
  );

  it(
    'fights classmates for two rounds or more, and no single hit takes half their health',
    () => {
      expect(average(classmates(), (r) => r.avgExchanges)).toBeGreaterThanOrEqual(
        CLASSMATE_EXCHANGES,
      );
      expect(average(classmates(), (r) => r.heavyHitRate)).toBeLessThanOrEqual(HEAVY_HITS);
    },
    TIMEOUT_MS,
  );

  it(
    'can take on D-rank work',
    () => {
      expect(average(foes(), (r) => r.winRate)).toBeGreaterThanOrEqual(D_FOES_FLOOR);
      expect(Math.min(...foes().map((r) => r.winRate))).toBeLessThanOrEqual(HARDEST_CEILING);
    },
    TIMEOUT_MS,
  );

  it(
    'beats an ordinary person but not a gang',
    () => {
      const ordinary = foes().filter(
        (r) => ctx.content.enemies.require(r.id).maxChakra <= ORDINARY_CHAKRA,
      );
      expect(ordinary.length).toBeGreaterThan(0);
      for (const r of ordinary) expect(r.winRate, r.id).toBeGreaterThanOrEqual(ORDINARY_FLOOR);
      const gang = {
        ...against(state(), foe(GANG[0])),
        enemies: GANG.map((id, i) => ({ ...foe(id), id: `${id}#${i}` })),
      };
      expect(contentBench(gang, SEEDS).winRate).toBeLessThanOrEqual(GANG_CEILING);
    },
    TIMEOUT_MS,
  );
}
