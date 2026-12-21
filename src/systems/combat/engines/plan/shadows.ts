import { joinedBeside } from './groups';
import type { CombatTechnique } from '../../contract';
import type { Rng } from '@/core';

import { alive, hasPerk } from '../../rules/body';
import { needsAim, type Card } from './cards';
import {
  bodiesAfforded,
  bodyCost,
  misleadChance,
  shadowBodies,
  shadowShare,
  SHADOW_BODIES_MAX,
} from '../../rules/shadowClones';
import { claimLine } from '../../rules/claims';
import { tell } from '../../rules/telling';
import { setHealth } from './health';
import { cloneCount, cloneKindFor, isWounding, type EffectUse } from '../../rules/verbs';
import { EMPTY_LOADOUT, fighterIn, patch, say, type PlanFighter, type Round } from './state';
import { seesTheRealBody } from '../../rules/eyes';
import { targetsFor } from './gate';

/**
 * Shadow clones in a planned fight (`rules/shadowClones.ts`): the technique splits its maker's
 * chakra with the clones it makes, and each comes in as a fighter of its own on its maker's side,
 * in the front row, with the maker's body and kit (all but the technique that made it) and a plan
 * made as the exchange ends (`summonPlans.ts`). The first hit that lands pops one
 * (`wound.ts`); if its maker falls, every clone of theirs goes with them.
 */

/**
 * Whether a technique makes shadow clones that fight: solid clones of no element, from a
 * technique that is the making and nothing else. One that wounds as well (a clone body blow, a
 * clone sword dance) uses its clones in the attack, as decoys beside its maker (`clones.ts`).
 */
export function makesShadows(t: CombatTechnique): boolean {
  if (isWounding(t)) return false;
  return t.effects.some(
    (e) => e.verb === 'clone' && cloneKindFor({ technique: t, effect: e }) === 'shadow',
  );
}

/** The shadow clones of a maker still standing. */
export function shadowsOf(round: Pick<Round, 'fighters'>, makerId: string): PlanFighter[] {
  return round.fighters.filter((f) => f.shadowOf === makerId && alive(f));
}

/** A copy of its maker, holding its share of their chakra, with a mind and a plan of its own. */
/**
 * A shadow clone's kit: its maker's, but for making more of them. One array a maker's kit, so
 * every clone of theirs shares it (and the fighter model it keys, `fighterModel.ts`).
 */
function shadowKit(kit: readonly CombatTechnique[]): readonly CombatTechnique[] {
  const known = SHADOW_KITS.get(kit);
  if (known) return known;
  const made = kit.filter((t) => !makesShadows(t));
  SHADOW_KITS.set(kit, made);
  return made;
}

const SHADOW_KITS = new WeakMap<readonly CombatTechnique[], readonly CombatTechnique[]>();

function copyOf(maker: PlanFighter, index: number, chakra: number): PlanFighter {
  const {
    called: _called,
    grammar: _grammar,
    reactions: _reactions,
    streak: _streak,
    clones: _clones,
    calls: _calls,
    summonsOut: _out,
    summonFates: _fates,
    summonsLost: _lost,
    perched: _perched,
    meditating: _meditating,
    holding: _holding,
    fellAt: _fell,
    ...body
  } = maker;
  return {
    ...body,
    id: `${maker.id}~shadow~${index}`,
    name: `${maker.name}’s shadow clone`,
    isPlayer: false,
    shadowOf: maker.id,
    chakra,
    row: 'front',
    loadout: EMPTY_LOADOUT,
    techniques: shadowKit(maker.techniques),
    used: [],
    uses: {},
    committed: null,
    gathering: false,
  };
}

/**
 * The highest number among a maker's clones this fight, on the field or gone from it (`cast`):
 * new ones are numbered past it, so a clone never takes the id of another, standing or not.
 */
function lastShadowIndex(round: Round, makerId: string): number {
  const prefix = `${makerId}~shadow~`;
  return [...round.fighters, ...(round.cast ?? [])].reduce(
    (most, f) =>
      f.id.startsWith(prefix) ? Math.max(most, Number(f.id.slice(prefix.length))) : most,
    0,
  );
}

/** The maker's turn on a shadow clone technique: the split, the clones, and any crowd. */
export function makeShadows(round: Round, actor: PlanFighter, use: EffectUse<'clone'>): Round {
  const maker = fighterIn(round, actor.id) ?? actor;
  const standing = shadowsOf(round, maker.id).length;
  const wanted = Math.min(shadowBodies(use.effect.power), SHADOW_BODIES_MAX - standing);
  // Each body costs its maker a share of their tank before the split (`bodyCost`).
  const bodies = bodiesAfforded(maker.chakra, maker.maxChakra, wanted);
  if (wanted > 0 && bodies <= 0) {
    return say(
      round,
      tell('{a} lack{a.s} the chakra to make a clone that can fight.', { a: actor }),
    );
  }
  if (bodies <= 0) {
    return say(
      round,
      tell('{a} already {a.has} as many clones as {a.they} can hold.', { a: actor }),
    );
  }
  const share = shadowShare(maker.chakra - bodies * bodyCost(maker.maxChakra), bodies);
  const made = lastShadowIndex(round, maker.id);
  const clones = Array.from({ length: bodies }, (_, i) => copyOf(maker, made + i + 1, share));
  const crowd = Math.max(0, cloneCount(maker.maxChakra, use) - bodies);
  const decoys =
    crowd > 0
      ? {
          clones: {
            techniqueId: use.technique.id,
            count: crowd,
            skill: 0,
            strikes: false,
            kind: 'shadow' as const,
            made: crowd,
          },
        }
      : {};
  const fighters = [...patch(round.fighters, maker.id, { chakra: share, ...decoys }), ...clones];
  const line =
    bodies === 1
      ? '{a} split{a.s} {a.their} chakra, and a clone of {a.them} bursts out of the smoke to fight.'
      : '{a} split{a.s} {a.their} chakra, and clones of {a.them} burst out of the smoke to fight.';
  const beside = joinedBeside(
    { ...round, fighters },
    clones.map((c) => c.id),
    maker,
  );
  return say({ ...round, fighters, ...beside }, tell(line, { a: actor }));
}

/**
 * Whom an attack aimed at a maker of shadow clones really goes for: the maker, or one of the
 * clones they can't tell apart from them (`misleadChance`).
 */
export function misled(
  round: Round,
  { actor, target, rng }: { actor: PlanFighter; target: PlanFighter | undefined; rng: Rng },
  card: Card,
): PlanFighter | undefined {
  // Eyes that see the chakra see which body is the maker (`rules/eyes.ts`).
  if (!target || !needsAim(card) || seesTheRealBody(actor)) return target;
  // Only a clone the attack could reach takes it in the maker's place (`gate.ts`).
  const clones = targetsFor(round, actor, card, shadowsOf(round, target.id));
  const odds = misleadChance(clones.length, {
    eyes: actor.attributes.perception,
    skill: target.attributes.ninjutsu,
    insight: hasPerk(actor, 'insight'),
  });
  return odds > 0 && rng.chance(odds) ? rng.pick(clones) : target;
}

/** A clone hit: it pops at once, whatever the hit (told as its fall). */
export function popLine(clone: PlanFighter): string {
  return claimLine(tell('{t} bursts in a puff of smoke.', { t: clone }), { fallen: true });
}

/** Its maker down: every clone of theirs goes with them. */
export function shadowsGone(round: Round, maker: PlanFighter): Round {
  const gone = shadowsOf(round, maker.id);
  if (gone.length === 0) return round;
  const popped = gone.reduce((r, c) => setHealth(r, c.id, 0, { cause: 'popped' }), round);
  // Told as their going, with their maker's fall.
  const line = tell('{a.poss} clones vanish with {a.them}.', { a: maker });
  return say(popped, claimLine(line, { fallen: true }));
}

/** As an exchange ends: popped clones leave the field. */
export function shadowsAfter(round: Round): Round {
  const fighters = round.fighters.filter((f) => f.shadowOf === undefined || alive(f));
  return fighters.length === round.fighters.length ? round : { ...round, fighters };
}
