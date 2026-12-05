import { blowsOf } from '@/systems/techniques';

import type { CombatTechnique } from '../../contract';
import { alive } from '../../rules/body';
import { techniqueDamage } from '../../rules/damage';
import { groundElementScale } from '../../rules/ground';
import { attackKindOf } from '../../rules/kit';
import { finisherScale } from '../../rules/team';
import { LETHAL_SCALE, strikesToKill } from '../../rules/lethal';
import { killingMoment } from './avoid';
import { areaSize, type EffectUse } from '../../rules/verbs';
import { elementBoost, recordHit } from './combo';
import { react, type Blow } from './react';
import type { Turn } from './senses';
import { isDazed } from './daze';
import { swarmPower, swarmStruck } from './swarm';
import { dustLanded, dustPower, dustStruck } from './dust';
import { fighterIn, say, type PlanFighter, type Round } from './state';
import { turnGoesOn } from './turnGoesOn';
import { approachOf } from '../../rules/tags';

/**
 * A technique's wounding effects in a planned fight: one blow, or a flurry's several, each
 * meeting the target's clones, defences and kit on its own (`react.ts`). The first has already
 * reached the target (the technique's avoid roll, `avoid.ts`); a flurry's later blows may each
 * be slipped like any blow.
 */

/** A technique aimed at one foe, as the fighters stand now. */
export interface Aimed extends Turn {
  readonly target: PlanFighter;
  /** It already made the avoid roll and reached the target: its first blow isn't slipped again. */
  readonly reached?: true;
}

/** The effects that wound. */
type Wounding = EffectUse<'damage' | 'area' | 'break'>;

function physical(t: CombatTechnique): boolean {
  return t.discipline === 'taijutsu' || t.discipline === 'kenjutsu';
}

/** How hard a wounding effect lands, and whether it strikes to kill (`rules/lethal.ts`). */
interface Force {
  readonly scale: number;
  readonly kills: boolean;
}

/** The blows a wounding effect lands as: one, or a flurry's share of it each. */
function blowsFor(aimed: Aimed, use: Wounding, { scale, kills }: Force): Blow[] {
  const { actor, target, rng } = aimed;
  const t = use.technique;
  const count = blowsOf(use.effect);
  const raw = (techniqueDamage(actor, target, use, rng.next()) * scale) / count;
  const first: Blow = {
    raw,
    what: t.name,
    dodgeable: t.discipline !== 'genjutsu',
    physical: physical(t),
    kind: attackKindOf(t),
    discipline: t.discipline,
    came: approachOf(t),
    technique: true,
    ...(t.element ? { element: t.element } : {}),
    ...(t.accuracy ? { accuracy: t.accuracy } : {}),
    // A killing blow goes through a guard as a break does: only a swap gets out of its way.
    ...(use.effect.verb === 'break' || kills ? { breaks: true } : {}),
    ...(use.effect.verb === 'area' ? { area: true, areaSize: areaSize(use.effect) } : {}),
  };
  const opening = aimed.reached ? { ...first, reached: true as const } : first;
  return Array.from({ length: count }, (_, i) =>
    i === 0 ? opening : { ...first, followUp: true as const },
  );
}

/** Each blow in turn, while the target and its maker still stand. */
function strike(round: Round, aimed: Aimed, blows: readonly Blow[]): Round {
  return blows.reduce((now, blow) => {
    const target = fighterIn(now, aimed.target.id);
    if (!target || !alive(target) || !turnGoesOn(now, aimed.actor.id)) return now;
    return react(now, { attacker: aimed.actor, target, blow, rng: aimed.rng });
  }, round);
}

/**
 * A wounding effect: harder on a foe left open by a daze or held by a seal (set-up and
 * payoff), in an element combo, and in a combination technique. A flurry lands as several
 * blows, each dodged on its own.
 */
export function damage(round: Round, aimed: Aimed, use: Wounding): Round {
  const { actor, target, boost } = aimed;
  const t = use.technique;
  const open = isDazed(target) || target.sealed > 0;
  const combo = elementBoost(round, actor, target.id, t);
  const ground = groundElementScale(round.ground, t.element);
  const pool = swarmPower(actor, t) * dustPower(actor, t);
  // A killing blow on a target who can't meet it hits to kill (`rules/lethal.ts`).
  const kills = strikesToKill(t, killingMoment(actor, target, round.fighters));
  const kill = kills ? LETHAL_SCALE : 1;
  const scale = finisherScale({ open }) * (combo?.scale ?? 1) * (boost ?? 1) * ground * pool * kill;
  const hit = strike(round, aimed, blowsFor(aimed, use, { scale, kills }));
  const after = fighterIn(hit, target.id)?.health ?? target.health;
  if (after === target.health) return hit;
  // Felled part-way by what met it (a riposte), its maker's turn is over and its combo goes
  // untold, but the blows that already landed did what they did to the target.
  const told = combo && turnGoesOn(hit, actor.id) ? say(hit, combo.line) : hit;
  const dealt = target.health - after;
  const stung = swarmStruck(recordHit(told, actor, target.id, t), target.id, t, dealt);
  const felt = {
    damage: dealt,
    physical: physical(t),
    ...(t.element ? { element: t.element } : {}),
  };
  return dustLanded(dustStruck(stung, target.id, felt), actor, target.id, t);
}
