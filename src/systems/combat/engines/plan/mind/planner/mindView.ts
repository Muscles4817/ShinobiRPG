import { statTier } from '@/systems/stats';

import type { PlanFighter, PlanState } from '../../state';
import type { Objective } from '../shape';
import { asKnownTo } from './fair';
import { silent } from './forward';
import { TIERS, type Tier } from './ladder';

/**
 * The fight as a thinking mind sees it, for every look it takes (the cards, `search.ts`; the
 * defences, `defence.ts`): only what it could know (`fair.ts`), the others' attributes off by its
 * tier's blur, told to no one. One view, so every look plays the same fight.
 */

/** A fixed fraction from a key: the same misjudgement every time this mind reads this foe. */
function hash01(key: string): number {
  let h = 2166136261;
  for (const ch of key) h = Math.imul(h ^ ch.charCodeAt(0), 16777619);
  h ^= h >>> 13;
  h = Math.imul(h, 0x5bd1e995);
  return ((h ^ (h >>> 15)) >>> 0) / 4294967296;
}

/** The fight as this mind believes it: the others' attributes off by its tier's blur, fixed for the fight. */
function believed(state: PlanState, selfId: string, blur: number): PlanState {
  if (blur === 0) return state;
  const off = (fighter: string, stat: string, v: number) =>
    Math.max(0, v * (1 + blur * (2 * hash01(`${selfId}/${fighter}/${stat}`) - 1)));
  const fighters = state.fighters.map((f) => {
    if (f.id === selfId) return f;
    const a = f.attributes;
    const attributes = Object.fromEntries(
      Object.entries(a).map(([k, v]) => [k, off(f.id, k, v)]),
    ) as typeof a; // the same keys back, each a number: what was read in
    return { ...f, attributes };
  });
  return { ...state, fighters };
}

export interface MindView {
  readonly tier: Tier;
  /** The fight as it believes it, silent. */
  readonly view: PlanState;
  /** Itself, in that view. */
  readonly self: PlanFighter;
  /** Whose worth the look weighs, and towards what (`value.ts`). */
  readonly mind: { readonly selfId: string; readonly objective: Objective | undefined };
}

export function mindView(state: PlanState, selfId: string): MindView | undefined {
  const real = state.fighters.find((f) => f.id === selfId);
  if (!real) return undefined;
  const tier = TIERS[statTier(real.attributes.intellect).grade];
  const view = silent(believed(asKnownTo(state, selfId), selfId, tier.blur));
  const self = view.fighters.find((f) => f.id === selfId);
  if (!self) return undefined;
  return { tier, view, self, mind: { selfId, objective: real.objective?.id } };
}

/** A line's worth over the seeds: the mean of what each played out to. */
export function meanOver(rollouts: number, worth: (seed: number) => number): number {
  const values = Array.from({ length: rollouts }, (_, seed) => worth(seed));
  return values.reduce((s, v) => s + v, 0) / rollouts;
}
