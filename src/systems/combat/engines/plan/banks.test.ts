import { DELIVERIES } from '@/systems/techniques';

import type { CombatTechnique } from '../../contract';
import { toldFrom } from '../../rules/narration';
import { NARRATION_CAUSES, type LowPool } from '../../storyContract';
import { castLine } from './castVoice';
import { breakLine } from './chainVoice';
import { told, type Bank, type Moment } from './fresh';
import { HIT_WEIGHTS, hitLine } from './hitVoice';
import type { SceneTag } from './scene';
import { confusedLine, knockLine, tracedLine } from './sceneVoice';
import { SEEN, SEEN_THROUGH } from './seenLines';
import { counterLine, dazeLine, missLine, missWhy, seenLine, stepLine } from './voice';

/**
 * Every bank, told as its callers tell it, always has a template that fits the moment: a bank
 * whose every line claims something is told only where its caller knows that holds, and a line
 * told with none that fit is marked `unfit` (which the honesty check fails on). Told across
 * moments of every kind (near the end or fresh, every scene) so a filter can't empty a bank.
 */

const A = { id: 'a', name: 'Aoi', grammar: 'she' } as const;
const T = { id: 't', name: 'Taro', grammar: 'he' } as const;
const LOWS: readonly (readonly LowPool[])[] = [[], ['health'], ['chakra'], ['breath']];
const TAGS: readonly (readonly SceneTag[])[] = [
  [],
  ['hurt', 'dry', 'opening', 'rival'],
  ['forest', 'late'],
  ['room', 'beast'],
];

/** Moments of every kind, each fighter low on whatever the case says. */
const MOMENTS: readonly Moment[] = LOWS.flatMap((low, l) =>
  Array.from({ length: 40 }, (_, i) => ({
    key: `${l}:${i}:x`,
    recent: [],
    tags: TAGS[i % TAGS.length] ?? [],
    facts: { low: { a: low, t: low }, down: [] },
  })),
);

const unfit = (line: string) => toldFrom(line).claims?.unfit === true;

/** Every line these tell, across every moment. */
function everywhere(say: (m: Moment) => string): string[] {
  return MOMENTS.map(say)
    .filter(unfit)
    .map((l) => toldFrom(l).text);
}

const technique = (delivery: (typeof DELIVERIES)[number]): CombatTechnique => ({
  id: `t-${delivery}`,
  name: 'Art',
  discipline: 'ninjutsu',
  element: 'fire',
  tags: { delivery: [delivery] },
  effects: [{ verb: 'damage', power: 10 }],
  chakraCost: 5,
});

describe('every bank has a template that fits wherever its callers tell it', () => {
  it('casts, by every delivery and either pool', () => {
    for (const d of DELIVERIES) {
      for (const pays of ['chakra', 'breath'] as const) {
        expect(everywhere((m) => castLine(m, A, technique(d), pays))).toEqual([]);
      }
    }
  });

  it('hits of every weight, guarded or not', () => {
    for (const weight of HIT_WEIGHTS) {
      const damage = { graze: 2, solid: 12, heavy: 25, crushing: 50 }[weight];
      for (const guarded of [true, false]) {
        const hit = {
          attacker: A,
          target: T,
          blow: { what: 'strike', kind: 'blow' as const, physical: true },
          damage,
          maxHealth: 100,
          guarded,
          smashed: false,
          dodgeTried: false,
        };
        expect(everywhere((m) => hitLine(m, hit))).toEqual([]);
      }
    }
  });

  it('slips by every cause, with or without a Dodge, and seen or seen through', () => {
    const slip = { target: T, attacker: A, what: 'Art' };
    for (const cause of [...NARRATION_CAUSES, null]) {
      for (const tried of [true, false]) {
        expect(everywhere((m) => missLine(m, missWhy(cause, tried), slip, cause))).toEqual([]);
      }
      for (const illusion of [true, false]) {
        expect(everywhere((m) => seenLine(m, slip, illusion, cause))).toEqual([]);
      }
    }
  });

  it('steps, knocks, counters, dazes, chains and an illusion riding a blow', () => {
    for (const to of ['close', 'mid', 'far'] as const) {
      for (const closing of [true, false]) {
        expect(everywhere((m) => stepLine(m, { actor: A, to, closing, foe: T }))).toEqual([]);
      }
    }
    expect(everywhere((m) => knockLine(m, T, 'far', false))).toEqual([]);
    expect(everywhere((m) => knockLine(m, T, 'close', true))).toEqual([]);
    expect(everywhere((m) => counterLine(m, T))).toEqual([]);
    expect(everywhere((m) => dazeLine(m, T))).toEqual([]);
    expect(everywhere((m) => confusedLine(m, T, A))).toEqual([]);
    expect(everywhere((m) => tracedLine(m, T, A))).toEqual([]);
    for (const why of ['missed', 'countered', 'out-of-reach', 'winded'] as const) {
      expect(everywhere((m) => breakLine(m, { actor: A, target: T }, why))).toEqual([]);
    }
  });

  it('marks a line told with no template that fit', () => {
    const claiming: Bank = { id: 'x', lines: [{ text: '{a} moves.', claims: { moved: 'a' } }] };
    const [m] = MOMENTS;
    expect(unfit(told(m!, claiming, { a: A }))).toBe(true);
    expect(SEEN.lines.length + SEEN_THROUGH.lines.length).toBeGreaterThan(0);
  });
});
