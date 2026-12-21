import { CAST_IDS, type CastId } from './matrixCast';
import { benchTimeout, THINKING } from './minds';
import { checkedDecisions, recorded, type Checked, type Expected } from './prediction';

/**
 * The prediction check (`docs/design/combat-ai-plan.md` Part 12, forward model drift): a thinking
 * fighter's look ahead against what happened. Thinking never runs in the pipeline, so the whole
 * check runs locally:
 *   npm run test:thinking -- --silent=false src/test/bench/prediction.test.ts
 * (`VITE_PREDICTION_SEEDS` seeds a pairing, 1 by default; each build meets the next three in the
 * cast). What it showed is kept in `docs/design/research/prediction-check.md`.
 */

const REPORT = THINKING || import.meta.env.VITE_BENCH_REPORT === 'true';

/** Each build against the next few in the cast, so every build fights from both sides. */
const OPPONENTS = 3;

function pairings(): (readonly [CastId, CastId])[] {
  return CAST_IDS.flatMap((a, i) =>
    Array.from(
      { length: OPPONENTS },
      (_, k) => [a, CAST_IDS[(i + k + 1) % CAST_IDS.length]!] as const,
    ),
  );
}

interface Gaps {
  n: number;
  bias: number;
  abs: number;
  spread: number;
  chakraBias: number;
  chakraAbs: number;
}

const EMPTY: Gaps = { n: 0, bias: 0, abs: 0, spread: 0, chakraBias: 0, chakraAbs: 0 };

function add(g: Gaps, e: Expected): Gaps {
  const gap = e.real.health - e.expected.health;
  const chakra = e.real.chakra - e.expected.chakra;
  return {
    n: g.n + 1,
    bias: g.bias + gap,
    abs: g.abs + Math.abs(gap),
    spread: g.spread + e.spread,
    chakraBias: g.chakraBias + chakra,
    chakraAbs: g.chakraAbs + Math.abs(chakra),
  };
}

const line = (label: string, g: Gaps) => {
  const f = (x: number) => (x / Math.max(1, g.n)).toFixed(3);
  return `| ${label} | ${g.n} | ${f(g.bias)} | ${f(g.abs)} | ${f(g.spread)} | ${f(g.chakraBias)} | ${f(g.chakraAbs)} |`;
};

describe.runIf(REPORT)('the prediction check', () => {
  it(
    'a thinking fighter’s look against the fight',
    () => {
      const seeds = Number(import.meta.env.VITE_PREDICTION_SEEDS ?? 1);
      const all: Checked[] = [];
      for (const [a, b] of pairings()) {
        for (let seed = 1; seed <= seeds; seed++)
          all.push(...checkedDecisions(recorded(a, b, seed)));
      }
      const matched = all.filter((c) => c.matched);
      // A rebuilt look that chose another card is not the look the fight saw: its gap means nothing.
      expect(matched.length / Math.max(1, all.length)).toBeGreaterThan(0.9);
      const gaps = (pick: (c: Checked) => Expected | undefined) =>
        matched.reduce((g, c) => {
          const e = pick(c);
          return e ? add(g, e) : g;
        }, EMPTY);
      console.warn(
        [
          `${all.length} decisions rebuilt, ${matched.length} chose the card the fight saw.`,
          '| Whose health, when | n | Bias (real − expected) | Mean gap | Look’s own spread | Chakra bias | Chakra mean gap |',
          '| --- | --- | --- | --- | --- | --- | --- |',
          line(
            'own, after one exchange',
            gaps((c) => c.self[0]),
          ),
          line(
            'other’s, after one exchange',
            gaps((c) => c.other[0]),
          ),
          line(
            'own, after two',
            gaps((c) => c.self[1]),
          ),
          line(
            'other’s, after two',
            gaps((c) => c.other[1]),
          ),
        ].join('\n'),
      );
    },
    benchTimeout(3_600_000),
  );
});
