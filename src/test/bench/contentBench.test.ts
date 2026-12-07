import { DISCIPLINES } from '@/systems/techniques';

import { against, classmate, classmateIds, contentBench, freshCharacter } from './content';
import { average } from './freshCharacterBench';
import { benchTimeout } from './minds';

/**
 * The content bench across every specialty (`freshCharacterBench.ts`): each has its file, and
 * the year's genin are beaten often enough on average.
 */

/** Against the genin of their year, a fresh character wins this often on average. */
const CLASSMATES_AVERAGE = 0.25;
/**
 * Fewer fights than each specialty's own (`SEEDS` there): the average over every specialty sits
 * well clear of the line (0.39 over a hundred seeds), and twenty land within a few points of it.
 */
const AVERAGE_SEEDS = 20;
const TIMEOUT_MS = benchTimeout(120_000);

const capitalised = (s: string) => `${s[0]!.toUpperCase()}${s.slice(1)}`;

describe('a fresh character of any specialty', () => {
  it('has a content bench of their own', () => {
    // Listed, never imported: a glob's modules load only when called.
    const files = Object.keys(import.meta.glob('./content*.test.ts'));
    for (const specialty of DISCIPLINES) {
      expect(files).toContain(`./content${capitalised(specialty)}.test.ts`);
    }
  });

  it(
    'holds their own against the genin of their year, on average',
    () => {
      const rates = DISCIPLINES.flatMap((specialty) => {
        const state = freshCharacter(specialty);
        return classmateIds(state).map((id) =>
          contentBench(against(state, classmate(state, id)), AVERAGE_SEEDS),
        );
      });
      expect(average(rates, (r) => r.winRate)).toBeGreaterThanOrEqual(CLASSMATES_AVERAGE);
    },
    TIMEOUT_MS,
  );
});
