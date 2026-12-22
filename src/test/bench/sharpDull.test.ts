import { statTier } from '@/systems/stats';

import { CAST_IDS } from './matrixCast';
import { benchTimeout, THINKING } from './minds';
import { EMPTY_TALLY, sharpDullBout, tallyOf, witted, type Tally } from './sharpDull';

/**
 * Sharp beats dull (`docs/design/combat-ai-plan.md` Part 12): the same build, intellect A against
 * E. The pipeline checks only that the two copies differ in intellect alone and that a bout is
 * reproducible (by instinct, as the pipeline plays). The measurement, both thinking against the
 * same pairing by instinct, runs locally:
 *   npm run test:thinking -- --silent=false src/test/bench/sharpDull.test.ts
 * (`VITE_SHARP_SEEDS` seeds a build, each fought from both sides; 6 by default). What it showed is
 * kept in `docs/design/research/sharp-beats-dull.md`.
 */

const REPORT = THINKING || import.meta.env.VITE_BENCH_REPORT === 'true';

describe('sharp against dull', () => {
  it('differ only in intellect, A against E', () => {
    const sharp = witted('rusher', 'sharp');
    const dull = witted('rusher', 'dull');
    expect(statTier(sharp.stats.intellect).grade).toBe('A');
    expect(statTier(dull.stats.intellect).grade).toBe('E');
    expect({ ...sharp.stats, intellect: 0 }).toEqual({ ...dull.stats, intellect: 0 });
  });

  it('fight the same bout the same way', () => {
    const setup = { seed: 5, sharpSide: 'foe', thinking: THINKING } as const;
    expect(sharpDullBout('versatile', setup)).toEqual(sharpDullBout('versatile', setup));
  });

  it.runIf(REPORT)(
    'over the cast, thinking against instinct',
    () => {
      const seeds = Number(import.meta.env.VITE_SHARP_SEEDS ?? 6);
      const pct = (t: Tally, n: number) => `${((100 * t.sharp) / n).toFixed(0)}%`;
      const row = (t: Tally, n: number) =>
        `${pct(t, n)} | ${((100 * t.dull) / n).toFixed(0)}% | ${(t.margin / n).toFixed(2)}`;
      const add = (a: Tally, b: Tally): Tally => ({
        sharp: a.sharp + b.sharp,
        dull: a.dull + b.dull,
        neither: a.neither + b.neither,
        margin: a.margin + b.margin,
      });
      let instinct = EMPTY_TALLY;
      let thinking = EMPTY_TALLY;
      const rows: string[] = [];
      for (const id of CAST_IDS) {
        const i = tallyOf(id, { seeds, thinking: false });
        const t = tallyOf(id, { seeds, thinking: true });
        instinct = add(instinct, i);
        thinking = add(thinking, t);
        rows.push(`| ${id} | ${row(i, 2 * seeds)} | ${row(t, 2 * seeds)} |`);
      }
      const n = 2 * seeds * CAST_IDS.length;
      console.warn(
        [
          `${n} bouts each way. Sharp wins: instinct ${pct(instinct, n)}, thinking ${pct(thinking, n)}; ` +
            `neither: ${instinct.neither} and ${thinking.neither}. Margin (sharp − dull health share): ` +
            `${(instinct.margin / n).toFixed(3)} and ${(thinking.margin / n).toFixed(3)}.`,
          '| Build | Sharp wins, instinct | Dull wins, instinct | Margin, instinct | Sharp wins, thinking | Dull wins, thinking | Margin, thinking |',
          '| --- | --- | --- | --- | --- | --- | --- |',
          ...rows,
        ].join('\n'),
      );
    },
    benchTimeout(3_600_000),
  );
});
