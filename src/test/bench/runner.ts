import { createRng, type Rng } from '@/core';
import {
  createPlanEngine,
  decisionsOf,
  type CombatEngine,
  type Decision,
  type CombatResult,
  type CombatSetup,
  type CombatState,
} from '@/systems/combat';

import { assertReasoned } from './reasonsCheck';
import { toSetup, type FighterSpec } from './fighters';
import { benchMinds } from './minds';
import { checkStory } from './storyCheck';

/**
 * Runs bench fights headless through the Plan & Watch engine, only via the `CombatEngine`
 * contract: start, then act until there is an outcome. The fighter plays their plan as it
 * stands (their remembered loadout, or the engine's default), begins every round as soon as
 * the card table comes up, and watches each exchange in turn so they can be counted.
 */

/**
 * A fight still going after this many exchanges (25 rounds) is called a stalemate: two
 * fighters who can't reach each other, or can't hurt each other. Worth knowing, not a crash.
 */
export const STALEMATE_EXCHANGES = 100;
export const DEFAULT_SEEDS = 40;

export interface FightRecord {
  readonly result: CombatResult | 'stalemate';
  /** Exchanges watched until the fight ended. */
  readonly exchanges: number;
  /** The player's health left, as a fraction of their maximum. */
  readonly healthLeft: number;
  /** The techniques the player used, in first-use order (none counted in a stalemate). */
  readonly used: readonly string[];
  /** The techniques any foe used (none counted in a stalemate). */
  readonly foesUsed: readonly string[];
}

export interface BenchReport {
  readonly fights: number;
  readonly winRate: number;
  /** Fights nobody had won after `STALEMATE_EXCHANGES`. */
  readonly stalemateRate: number;
  /** Stalemates count as `STALEMATE_EXCHANGES`. */
  readonly avgExchanges: number;
  /** The player's average health left, as a fraction of their maximum. */
  readonly avgHealthLeft: number;
  /** Every fight, for finer questions (see `endedWithin`, `wonWithin`). */
  readonly records: readonly FightRecord[];
}

function step(engine: CombatEngine, state: CombatState, optionId: string, rng: Rng) {
  const next = engine.act(state, { optionId }, rng);
  if (!next.ok) throw new Error(`Bench option ${optionId} refused: ${next.error}`);
  // Every bench fight holds its story to the fight as it goes (`storyCheck.ts`).
  checkStory(next.value, state);
  return next.value;
}

/** A fight between groups: the player and their allies against one or more foes. */
export interface Skirmish {
  readonly player: FighterSpec;
  readonly allies: readonly FighterSpec[];
  readonly foes: readonly FighterSpec[];
  /** Both sides fight by their own judgement: no one keeps the player's plan for them. */
  readonly watch?: boolean;
  /** What the fight is fought under: how it opens, the ground. */
  readonly context?: Pick<CombatSetup, 'opening' | 'ground'>;
}

/** One seeded fight of `player` against `opponent`. */
export function fightOnce(player: FighterSpec, opponent: FighterSpec, seed: number): FightRecord {
  return skirmishOnce({ player, allies: [], foes: [opponent] }, seed);
}

/** One seeded fight between groups. */
export function skirmishOnce(skirmish: Skirmish, seed: number): FightRecord {
  return played(skirmish, seed, false).record;
}

/** One seeded fight between groups, traced: why everyone chose each move (`decisionsOf`). */
export function tracedSkirmish(skirmish: Skirmish, seed: number): TracedFight {
  const { record, state } = played(skirmish, seed, true);
  const decisions = decisionsOf(state);
  // Every choice says what it weighed (`reasonsCheck.ts`).
  assertReasoned(decisions);
  return { record, decisions };
}

export interface TracedFight {
  readonly record: FightRecord;
  readonly decisions: readonly Decision[];
}

function played(
  { player, allies, foes, watch, context }: Skirmish,
  seed: number,
  trace: boolean,
): { record: FightRecord; state: CombatState } {
  const engine = createPlanEngine();
  const rng = createRng(seed);
  let state = engine.start(
    {
      player: toSetup(player, 'player'),
      allies: allies.map((a, i) => toSetup(a, `ally-${i}`)),
      enemies: foes.map((f, i) => toSetup(f, i === 0 ? 'foe' : `foe-${i}`)),
      canFlee: false,
      ...(player.plan ? { plan: player.plan } : {}),
      ...(watch ? { watch: true } : {}),
      ...(trace ? { trace: true } : {}),
      ...benchMinds(),
      ...context,
    },
    rng,
  );
  let exchanges = 0;
  while (!engine.outcome(state)) {
    if (exchanges >= STALEMATE_EXCHANGES)
      return { record: stalemate(player, state, engine), state };
    const atTable = engine.view(state).options.some((o) => o.id === 'begin');
    if (atTable) state = step(engine, state, 'begin', rng);
    else {
      state = step(engine, state, 'next', rng);
      exchanges += 1;
    }
  }
  const outcome = engine.outcome(state)!;
  const record: FightRecord = {
    result: outcome.result,
    exchanges,
    healthLeft: healthFraction(player, outcome.player),
    used: outcome.used?.player?.techniqueIds ?? [],
    foesUsed: Object.entries(outcome.used ?? {}).flatMap(([id, usage]) =>
      id.startsWith('foe') ? usage.techniqueIds : [],
    ),
  };
  return { record, state };
}

function healthFraction(player: FighterSpec, now: { readonly health: number }): number {
  return now.health / toSetup(player, 'player').maxHealth;
}

function stalemate(player: FighterSpec, state: CombatState, engine: CombatEngine): FightRecord {
  const self = engine.view(state).combatants.find((c) => c.id === 'player');
  const health = self?.health ?? 0;
  return {
    result: 'stalemate',
    exchanges: STALEMATE_EXCHANGES,
    healthLeft: healthFraction(player, { health }),
    used: [],
    foesUsed: [],
  };
}

function mean(values: readonly number[]): number {
  return values.length === 0 ? 0 : values.reduce((sum, v) => sum + v, 0) / values.length;
}

/** `seeds` fights of `player` against `opponent`, summarised. */
export function bench(player: FighterSpec, opponent: FighterSpec, seeds = DEFAULT_SEEDS) {
  return benchSkirmish({ player, allies: [], foes: [opponent] }, seeds);
}

/** `seeds` fights between groups, summarised. */
export function benchSkirmish(skirmish: Skirmish, seeds = DEFAULT_SEEDS): BenchReport {
  const records = Array.from({ length: seeds }, (_, i) => skirmishOnce(skirmish, i + 1));
  const report: BenchReport = {
    fights: records.length,
    winRate: records.filter((r) => r.result === 'victory').length / records.length,
    stalemateRate: records.filter((r) => r.result === 'stalemate').length / records.length,
    avgExchanges: mean(records.map((r) => r.exchanges)),
    avgHealthLeft: mean(records.map((r) => r.healthLeft)),
    records,
  };
  return report;
}

/** Fraction of fights that ended within `exchanges` exchanges. */
export function endedWithin(report: BenchReport, exchanges: number): number {
  return report.records.filter((r) => r.exchanges <= exchanges).length / report.fights;
}

/** Fraction of fights the player won within `exchanges` exchanges. */
export function wonWithin(report: BenchReport, exchanges: number): number {
  const won = report.records.filter((r) => r.result === 'victory' && r.exchanges <= exchanges);
  return won.length / report.fights;
}

/** Fraction of fights in which the player (or, with `by: 'foes'`, a foe) used this technique. */
export function usedIn(report: BenchReport, techniqueId: string, by: 'player' | 'foes' = 'player') {
  const used = (r: FightRecord) => (by === 'player' ? r.used : r.foesUsed);
  return report.records.filter((r) => used(r).includes(techniqueId)).length / report.fights;
}

/** One line for logs: "Rusher (genin) v Brute (genin): 72% won, 9.3 exchanges, 41% health". */
export function summarise(player: FighterSpec, opponent: FighterSpec, report: BenchReport): string {
  const pct = (n: number) => `${Math.round(n * 100)}%`;
  return (
    `${player.name} v ${opponent.name}: ${pct(report.winRate)} won, ` +
    `${pct(report.stalemateRate)} stalemate, ` +
    `${report.avgExchanges.toFixed(1)} exchanges, ${pct(report.avgHealthLeft)} health left`
  );
}

/** Whether the benches print what they measure (`VITE_BENCH_REPORT=true`). */
export const BENCH_REPORT = import.meta.env.VITE_BENCH_REPORT === 'true';

/** The report, printed as well when `VITE_BENCH_REPORT=true`. */
export function logged(player: FighterSpec, opponent: FighterSpec, report: BenchReport) {
  if (BENCH_REPORT) console.warn(summarise(player, opponent, report));
  return report;
}

/** `bench` at the default seeds, printed as well when `VITE_BENCH_REPORT=true`. */
export function head(player: FighterSpec, opponent: FighterSpec): BenchReport {
  return logged(player, opponent, bench(player, opponent));
}
