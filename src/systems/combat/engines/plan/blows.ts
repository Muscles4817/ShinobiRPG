import type { Rng } from '@/core';

import { alive } from '../../rules/body';
import { react, type Blow } from './react';
import { fighterIn, type PlanFighter, type Round } from './state';
import { turnGoesOn } from './turnGoesOn';

/**
 * A turn's blows landing one after another, a technique's flurry (`wounding.ts`) or a weapon's
 * (`arms.ts`): each meets the target's clones, defences and kit on its own (`react.ts`), and only
 * while the target stands and its maker's turn goes on (`turnGoesOn`). What the blows that landed
 * did is the caller's to follow up, even when its maker fell part-way.
 */

/** Who strikes whom, and the luck the blows are thrown with. */
export interface Striking {
  readonly actor: PlanFighter;
  readonly target: PlanFighter;
  readonly rng: Rng;
}

/** Each blow in turn, while the target and its maker still stand. */
export function blowByBlow(round: Round, striking: Striking, blows: readonly Blow[]): Round {
  const { actor, target, rng } = striking;
  return blows.reduce((now, blow) => {
    const struck = fighterIn(now, target.id);
    if (!struck || !alive(struck) || !turnGoesOn(now, actor.id)) return now;
    return react(now, { attacker: actor, target: struck, blow, rng });
  }, round);
}
