import { createRng } from '@/core';
import { createPlanEngine, decisionsOf, type Decision } from '@/systems/combat';

import { toSetup } from './fighters';
import { castMember, CAST_IDS, type CastId } from './matrixCast';
import { castTally, EMPTY_TALLY, EVERY_WHY, tallied, tallyTable } from './decisions';
import { skirmishOnce, tracedSkirmish, type Skirmish } from './runner';
import { benchMinds, benchTimeout, THINKING } from './minds';
import { unreasoned } from './reasonsCheck';

/**
 * The decision log (`decisionLog.ts`) records today's AI without changing it: a traced fight
 * ends exactly as the same fight untraced, every turn and every announcement carries a known
 * reason, and a weighted pick says what it passed over. Set `VITE_BENCH_REPORT=true` to print the
 * baseline table over the whole cast (`docs/design/research/decision-baseline.md`).
 */

const PAIRS: readonly (readonly [CastId, CastId])[] = [
  ['rusher', 'illusionist'],
  ['stalker', 'mistBlade'],
  ['summoner', 'gates'],
  ['medic', 'assassin'],
  ['cloner', 'counterer'],
];
const SEEDS = 6;

function skirmish(a: CastId, b: CastId, watch: boolean): Skirmish {
  return { player: castMember(a, 'chunin'), allies: [], foes: [castMember(b, 'chunin')], watch };
}

describe('the decision log', () => {
  it.each(PAIRS)('%s against %s ends the same traced or not', (a, b) => {
    for (const watch of [false, true]) {
      for (let seed = 1; seed <= SEEDS; seed++) {
        const plain = skirmishOnce(skirmish(a, b, watch), seed);
        const traced = tracedSkirmish(skirmish(a, b, watch), seed);
        expect({ ...traced.record, seed, watch }).toEqual({ ...plain, seed, watch });
      }
    }
  });

  // Thinking fights are played only in `npm run test:thinking` (`minds.ts`); there, the pairs
  // above already think, and this one says so of a fight both sides think through.
  it.runIf(THINKING)('a fight thought through ends the same traced or not', () => {
    for (let seed = 1; seed <= 2; seed++) {
      const plain = skirmishOnce(skirmish('rusher', 'illusionist', true), seed);
      const traced = tracedSkirmish(skirmish('rusher', 'illusionist', true), seed);
      expect(traced.record).toEqual(plain);
      expect(traced.decisions.some((d) => d.why === 'planned')).toBe(true);
    }
  });

  it('gives every turn and announcement a known reason', () => {
    const known = new Set<string>(EVERY_WHY);
    for (const [a, b] of PAIRS) {
      const { record, decisions } = tracedSkirmish(skirmish(a, b, true), 1);
      const turns = decisions.filter((d) => d.phase === 'turn');
      expect(turns.length).toBeGreaterThanOrEqual(record.exchanges);
      expect(decisions.filter((d) => d.phase === 'announce').length).toBeGreaterThan(0);
      for (const d of decisions) expect(known.has(d.why)).toBe(true);
      expect(turns.every((d) => d.fighterId !== '')).toBe(true);
    }
  });

  it('says what every choice weighed: a plan its slots, a rethought defence its scores', () => {
    const pairs = [...PAIRS, ['rusher', 'powerhouse'] as const];
    const decisions = pairs.flatMap(([a, b]) => tracedSkirmish(skirmish(a, b, true), 1).decisions);
    // Never nothing (`tracedSkirmish` holds every traced bench fight to it too).
    expect(decisions.every((d) => d.reasons.length > 0)).toBe(true);
    const fromSlots = decisions.filter((d) => d.why === 'slot');
    expect(fromSlots.length).toBeGreaterThan(0);
    for (const d of fromSlots) {
      const slots = d.reasons.find((r) => r.k === 'slots');
      expect(slots?.k === 'slots' && slots.slots.at(-1)).toMatchObject({ verdict: 'played' });
    }
    const between = decisions.filter((x) => x.phase === 'between');
    // The rusher against the powerhouse rethinks its defences between rounds on this seed.
    expect(between.length).toBeGreaterThan(0);
    for (const d of between) {
      expect(d.reasons[0]?.k).toBe('defence');
    }
  });

  it('holds a decision to the reasons its way of choosing implies', () => {
    const plan: Decision = {
      round: 1,
      phase: 'turn',
      fighterId: 'foe',
      source: 'plan',
      why: 'slot',
      card: 'strike',
      reasons: [{ k: 'rule', why: 'slot' }],
    };
    expect(unreasoned([plan])).toBe(plan);
    const slots = { k: 'slots' as const, band: 'close' as const, slots: [] };
    expect(unreasoned([{ ...plan, reasons: [slots] }])).toBeUndefined();
    const thought: Decision = { ...plan, why: 'planned', reasons: [slots] };
    expect(unreasoned([thought])).toBe(thought);
  });

  it('says what a weighted pick passed over, with odds that add up', () => {
    const weighed = PAIRS.flatMap(([a, b]) =>
      tracedSkirmish(skirmish(a, b, true), 2).decisions.filter((d) => d.why === 'weighted'),
    );
    expect(weighed.length).toBeGreaterThan(0);
    for (const d of weighed) {
      const total = (d.odds ?? []).reduce((sum, o) => sum + o.share, 0);
      expect(total).toBeCloseTo(1, 5);
      expect(d.odds?.some((o) => o.card === d.card)).toBe(true);
    }
  });

  it('a played announcement follows the announcement made for that exchange', () => {
    const { decisions } = tracedSkirmish(skirmish('rusher', 'illusionist', true), 3);
    const kept = decisions.filter((d) => d.phase === 'turn' && d.why === 'announced');
    expect(kept.length).toBeGreaterThan(0);
    for (const turn of kept) {
      const told = decisions.findLast(
        (d) => d.phase === 'announce' && d.fighterId === turn.fighterId && d.round < turn.round + 1,
      );
      expect(told?.card).toBe(turn.card);
    }
  });

  it('keeps nothing for a fight that is not traced', () => {
    const setup = {
      player: toSetup(castMember('rusher', 'chunin'), 'player'),
      allies: [],
      enemies: [toSetup(castMember('stalker', 'chunin'), 'foe')],
      canFlee: false,
      ...benchMinds(),
    };
    const engine = createPlanEngine();
    expect(decisionsOf(engine.start(setup, createRng(1)))).toEqual([]);
    const traced = engine.start({ ...setup, trace: true }, createRng(1));
    expect(tallied(EMPTY_TALLY, decisionsOf(traced)).announcements).toBe(1);
  });

  it.runIf(import.meta.env.VITE_BENCH_REPORT === 'true')(
    'prints the baseline over the whole cast',
    () => {
      const tally = castTally(CAST_IDS, 3);
      const kept = `${((100 * tally.kept) / Math.max(1, tally.announcements)).toFixed(1)}%`;
      console.warn(`${tally.fights} fights; announcements played as told: ${kept}`);
      console.warn(tallyTable(tally));
    },
    benchTimeout(600_000),
  );
});
