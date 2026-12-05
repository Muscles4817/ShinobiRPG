import { alive } from '../../rules/body';
import { claimLine } from '../../rules/claims';
import { tell } from '../../rules/telling';
import { strikeWith, throwWith, volleyWith, type Attack } from '../../rules/weapons';
import { react, type Blow } from './react';
import type { Turn } from './senses';
import { canDaze, dazeIn } from './daze';
import { blowWord } from './scene';
import { RUSH_SCALE } from './rushing';
import { fighterIn, patch, say, type PlanFighter, type Round } from './state';
import { turnGoesOn } from './turnGoesOn';
import { plainApproach } from '../../rules/tags';

/**
 * The strike and kunai cards, as the fighter's weapons make them (`rules/weapons.ts`): a blade's
 * cut, knuckles' heavier blows, better throwing steel or senbon. Once a hit lands, what the
 * weapon does besides wounding follows: a senbon or a unique weapon may daze, a draining one
 * drinks the target's chakra.
 */

/**
 * The blows a strike lands as: a plain strike goes by the striker's own word for it (a wolf's
 * bite, a spirit's touch), and several blades split it into a flurry whose later blows only a
 * Dodge stands in the way of.
 */
function blowsOf(attack: Attack, thrown: boolean, striker: PlanFighter): Blow[] {
  const first: Blow = {
    raw: attack.raw / attack.blows,
    what: attack.what === 'strike' ? blowWord(striker) : attack.what,
    dodgeable: true,
    physical: !thrown,
    kind: attack.kind,
    came: plainApproach(attack.kind, thrown),
    ...(attack.pierce > 0 ? { pierce: attack.pierce } : {}),
    ...(attack.hit ? { hit: attack.hit } : {}),
  };
  return Array.from({ length: attack.blows }, (_, i) =>
    i === 0 ? first : { ...first, followUp: true as const },
  );
}

/** A hit that landed: the target lost health to it. */
function landed(before: PlanFighter, after: Round): number {
  const now = fighterIn(after, before.id);
  return now ? before.health - now.health : 0;
}

function dazeOnHit(round: Round, { target, rng }: Turn, chance: number): Round {
  const struck = target && fighterIn(round, target.id);
  if (chance <= 0 || !struck || !alive(struck) || !canDaze(struck, round.number)) return round;
  if (!rng.chance(chance)) return round;
  return say(
    { ...round, fighters: patch(round.fighters, struck.id, dazeIn(round.number)) },
    // Of the blow just told, in this same turn.
    claimLine(tell('{t} reel{t.s} from the blow.', { t: struck }), { pointsBack: true }),
  );
}

function drainOnHit(round: Round, turn: Turn, drained: number): Round {
  const struck = turn.target && fighterIn(round, turn.target.id);
  const self = fighterIn(round, turn.actor.id);
  const taken = struck ? Math.min(struck.chakra, Math.round(drained)) : 0;
  if (!struck || !self || taken <= 0) return round;
  const fighters = patch(
    patch(round.fighters, struck.id, { chakra: struck.chakra - taken }),
    self.id,
    { chakra: Math.min(self.maxChakra, self.chakra + taken) },
  );
  const line = tell('{a.poss} weapon drinks {t.poss} chakra.', { a: self, t: struck });
  return say({ ...round, fighters }, line);
}

/** Plays the strike or kunai card at the turn's target. */
export function strike(round: Round, turn: Turn, thrown: boolean, rush = false): Round {
  const { actor, target, rng } = turn;
  if (!target) return round;
  const swung = (thrown ? throwWith : strikeWith)(actor, target, rng.next());
  const attack = rush ? { ...swung, raw: swung.raw * RUSH_SCALE } : swung;
  return attackLands(round, turn, { attack, thrown, light: rush });
}

/** A volley of shuriken at the turn's target: thrown steel in several light blows. */
export function volley(round: Round, turn: Turn): Round {
  const { actor, target, rng } = turn;
  if (!target) return round;
  const attack = volleyWith(actor, target, rng.next());
  return attackLands(round, turn, { attack, thrown: true, light: true });
}

interface Landing {
  readonly attack: Attack;
  readonly thrown: boolean;
  /** Each blow is light: a rusher's as they land, a volley's shuriken. */
  readonly light: boolean;
}

function attackLands(round: Round, turn: Turn, { attack, thrown, light }: Landing): Round {
  const { actor, target, rng } = turn;
  if (!target) return round;
  const blows = blowsOf(attack, thrown, actor).map((b) =>
    light ? { ...b, light: true as const } : b,
  );
  const after = blows.reduce((now, blow) => {
    const struck = fighterIn(now, target.id);
    if (!struck || !alive(struck) || !turnGoesOn(now, actor.id)) return now;
    return react(now, { attacker: actor, target: struck, blow, rng });
  }, round);
  // Felled by what met the blow (a riposte), its maker's turn is over.
  if (!turnGoesOn(after, actor.id)) return after;
  const damage = landed(target, after);
  if (damage <= 0) return after;
  const dazed = dazeOnHit(after, turn, attack.daze);
  return attack.drain > 0 ? drainOnHit(dazed, turn, damage * attack.drain) : dazed;
}

/** The blow a rusher throws as they land: a plain strike, lighter (`closeQuarters.ts`). */
export function rushStrike(round: Round, turn: Turn): Round {
  return strike(round, turn, false, true);
}
