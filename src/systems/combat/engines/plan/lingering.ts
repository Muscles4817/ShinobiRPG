import { driveWith } from '../../rules/throws';
import type { Rng } from '@/core';
import type { AfflictionKind, Delivery } from '@/systems/techniques';

import type { CombatTechnique } from '../../contract';
import { tagsOf } from '../../rules/tags';

import { alive, holdTurns } from '../../rules/body';
import { techniqueDamage } from '../../rules/damage';
import { harmLine, reactionLine } from '../../rules/narration';
import { RANGE_LABEL } from '../../rules/range';
import {
  ABSORB_SHARE,
  afflicted,
  afflictionFrom,
  afflictionsTick,
  drainAmount,
  isPinned,
  profileOf,
  poisonSap,
  riposteFrom,
  riposteTechnique,
  withSap,
  type Affliction,
  type EffectUse,
  type LingeringMemory,
} from '../../rules/verbs';
import { withAntidote } from '../../rules/provisions';
import { pairsMoved } from './groundPlay';
import { drainWill } from './will';
import { canHit } from './rows';
import { fighterIn, patch, say, type PlanFighter, type Round } from './state';
import { startHolding } from './holding';
import { taken, wound } from './wound';
import { knockLine } from './sceneVoice';
import { dustGrip } from './dust';
import { momentOf } from './voice';
import { tell } from '../../rules/telling';
import { distanceBetween } from './distance';
import { recoveredAfter } from './recovery';

/**
 * The verbs that leave something behind in a planned fight (`rules/verbs/lingering.ts`): a
 * throw or a pull changes the distance, a pin holds a foe where they stand, a drain draws
 * their chakra out, a burn, bleed or poison lingers for a few exchanges, and a riposte answers
 * the next blow before it lands. Pins and harms wear off at the end of each exchange.
 */

interface Aim {
  readonly actor: PlanFighter;
  readonly target: PlanFighter;
}

/** A throw or a pull: only the one thrown and whoever threw them move apart or together. */
export function knock(round: Round, { actor, target }: Aim, use: EffectUse<'knock'>): Round {
  const { to } = use.effect;
  if (distanceBetween(round, actor.id, target.id) === to) return round;
  const where = RANGE_LABEL[to].toLowerCase();
  const line = knockLine(momentOf(round, target.id), target, where, to === 'close');
  return pairsMoved(round, [{ a: actor.id, b: target.id, to }], line);
}

/** How a hold lands, in the words of how it reaches and what it does (`rules/tags`). */
function holdLine(t: CombatTechnique): string {
  const tags = tagsOf(t);
  if (tags.lands.includes('mirrored')) {
    return "{a.poss} shadow joins {t.poss}, and {t.they} can't move but as {a.they} move{a.ps}.";
  }
  if (tags.lands.includes('crushed')) return 'It closes round {t} and starts to crush.';
  if (tags.lands.includes('dreaming')) return '{t} {t.is} held fast in the illusion.';
  return HOLD_BY[tags.delivery[0] ?? 'strike'] ?? '{t} {t.is} pinned to the spot.';
}

const HOLD_BY: Readonly<Partial<Record<Delivery, string>>> = {
  'from-ground': 'It wraps {t} from the feet up.',
  threads: 'The threads draw tight round {t}.',
  grapple: '{a} lock{a.s} {t} in a hold.',
};

export function pin(round: Round, { actor, target }: Aim, use: EffectUse<'pin'>): Round {
  // The target counts an exchange down as it ends, the one it was pinned in too: hold one more.
  const pinned = Math.max(target.pinned ?? 0, holdTurns(use.effect) + 1);
  // What it takes to break it, struggling or pulled out (`struggle.ts`).
  const grip = {
    drive: driveWith(actor, use) * dustGrip(actor, use.technique),
    discipline: use.technique.discipline,
    resist: profileOf(use.effect).resist,
  };
  const caught = say(
    relinger(round, target.id, { pinned, grip }),
    tell(holdLine(use.technique), { t: target, a: actor }),
  );
  // A channelled pin keeps its caster's hands on it (`holding.ts`).
  return use.effect.channelled ? startHolding(caught, actor.id, target.id) : caught;
}

export function drain(round: Round, { actor, target }: Aim, use: EffectUse<'drain'>): Round {
  if (use.effect.will) return drainWill(round, { actor, target }, use);
  const taken = Math.min(target.chakra, drainAmount(actor, target, use, driveWith(actor, use)));
  if (taken <= 0) return say(round, tell('{t} {t.has} no chakra left to draw.', { t: target }));
  const drained = patch(round.fighters, target.id, { chakra: target.chakra - taken });
  if (!use.effect.absorb) {
    return say(
      { ...round, fighters: drained },
      tell('{t.poss} chakra drains away.', { t: target }),
    );
  }
  const user = fighterIn({ ...round, fighters: drained }, actor.id) ?? actor;
  const chakra = Math.min(user.maxChakra, user.chakra + Math.round(taken * ABSORB_SHARE));
  return say(
    { ...round, fighters: patch(drained, actor.id, { chakra }) },
    tell('{t.poss} chakra flows into {a}.', { t: target, a: actor }),
  );
}

const STRUCK: Readonly<Record<AfflictionKind, string>> = {
  burn: '{t} {t.is} set alight.',
  bleed: '{t} {t.is} cut and bleeding.',
  poison: 'Poison seeps into {t}.',
};

const LINGERS: Readonly<Record<AfflictionKind, string>> = {
  burn: 'The burns on {t} keep searing.',
  bleed: '{t.poss} wounds keep bleeding.',
  poison: 'The poison gnaws at {t}.',
};

/** The harm just landed (always last) wears off sooner on a fighter with an antidote in them. */
function withAntidoteOn(target: PlanFighter, list: readonly Affliction[]): Affliction[] {
  const fresh = list.at(-1);
  return fresh ? [...list.slice(0, -1), withAntidote(target, fresh)] : [...list];
}

export function afflict(round: Round, { actor, target }: Aim, use: EffectUse<'afflict'>): Round {
  const fresh = afflictionFrom(actor, target, use, driveWith(actor, use));
  const afflictions = withAntidoteOn(target, afflicted(target.afflictions ?? [], fresh));
  const sapping = fresh.harm === 'poison' && !target.sapped;
  const sapped = sapping ? poisonSap(target.attributes) : undefined;
  const change = sapped
    ? { afflictions, sapped, attributes: withSap(target.attributes, sapped, -1) }
    : { afflictions };
  return say(relinger(round, target.id, change), tell(STRUCK[fresh.harm], { t: target }));
}

export function readyRiposte(round: Round, actor: PlanFighter, use: EffectUse<'counter'>): Round {
  return say(
    relinger(round, actor.id, { riposte: riposteFrom(use, round.number) }),
    tell('{a} settle{a.s} into a stance, ready to answer.', { a: actor }),
  );
}

/** A blow about to land, as far as a riposte cares. */
export interface Incoming {
  readonly attacker: PlanFighter;
  readonly target: PlanFighter;
  readonly blow: { readonly physical: boolean; readonly followUp?: true };
  readonly rng: Rng;
}

/**
 * A fighter with their lingering state replaced: a field left out of `change` is kept, one set
 * to null is cleared (a spent riposte, a poison's sap given back).
 */
type LingeringChange = {
  readonly [K in keyof LingeringMemory]?: NonNullable<LingeringMemory[K]> | null;
} & { readonly attributes?: PlanFighter['attributes'] };

function relinger(round: Round, id: string, change: LingeringChange): Round {
  const fighters = round.fighters.map((f) => {
    if (f.id !== id) return f;
    const { pinned: _p, grip: _g, afflictions: _a, sapped: _s, riposte: _r, ...rest } = f;
    const pick = <K extends keyof LingeringMemory>(key: K) => {
      const value = (key in change ? change[key] : f[key]) ?? null;
      return value === null ? {} : { [key]: value };
    };
    return {
      ...rest,
      ...(change.attributes ? { attributes: change.attributes } : {}),
      ...pick('pinned'),
      ...pick('grip'),
      ...pick('afflictions'),
      ...pick('sapped'),
      ...pick('riposte'),
    };
  });
  return { ...round, fighters };
}

function answers(round: Round, { attacker, target, blow }: Incoming): boolean {
  return (
    target.riposte !== undefined &&
    blow.physical &&
    !blow.followUp &&
    // Only a blow thrown up close can be answered: a throw from across the field is out of reach.
    distanceBetween(round, attacker.id, target.id) === 'close' &&
    canHit(target, { kind: 'counter', waits: 'blow' }, attacker, round.fighters)
  );
}

/**
 * A readied riposte answers the first blow of a hand-to-hand or blade attack up close before it
 * lands.
 * If it fells the attacker, their blow never comes.
 */
export function riposteFirst(round: Round, hit: Incoming): { round: Round; stopped: boolean } {
  const { attacker, target, rng } = hit;
  const ready = target.riposte;
  if (!ready || !answers(round, hit)) return { round, stopped: false };
  const use = {
    technique: riposteTechnique(ready),
    effect: { verb: 'damage', power: ready.power },
  } as const;
  const raw = techniqueDamage(target, attacker, use, rng.next());
  const damage = taken(attacker, Math.max(1, raw));
  const line = harmLine(
    reactionLine(
      tell('{t} answer{t.s} with {what}.', { t: target, what: ready.name }),
      { by: target.id, on: attacker.id },
      'countered',
    ),
    damage,
  );
  const spent = relinger(round, target.id, { riposte: null });
  const after = wound(spent, { who: attacker.id, damage, by: target.id }, line);
  const standing = fighterIn(after, attacker.id);
  return { round: after, stopped: !standing || !alive(standing) };
}

/** A pin an exchange looser: gone, with what it remembered, once it runs out. */
function pinLoosened(f: PlanFighter): LingeringChange {
  const pinned = Math.max(0, (f.pinned ?? 0) - 1);
  return pinned > 0 ? { pinned } : { pinned: null, grip: null };
}

/** Lingering harm on one fighter at the end of an exchange, and what wears off. */
function lingerOn(round: Round, f: PlanFighter, exchange: number): Round {
  const riposte = f.riposte && f.riposte.until >= exchange ? f.riposte : undefined;
  const { harm, left } = afflictionsTick(f.afflictions ?? []);
  const poisoned = left.some((a) => a.harm === 'poison');
  const restore = f.sapped && !poisoned ? f.sapped : undefined;
  const kept = relinger(round, f.id, {
    ...pinLoosened(f),
    riposte: riposte ?? null,
    afflictions: left.length > 0 ? left : null,
    ...(restore ? { sapped: null, attributes: withSap(f.attributes, restore, 1) } : {}),
  });
  const [worst] = f.afflictions ?? [];
  if (harm <= 0 || !worst || !alive(f)) return kept;
  // What the burn or poison takes, never more than is left to take (`taken`).
  const hurt = taken(f, harm);
  const line = harmLine(tell(LINGERS[worst.harm], { t: f }), hurt);
  return wound(kept, { who: f.id, damage: hurt }, line);
}

/** At the end of an exchange: harms linger and wear down, pins loosen, ripostes lapse. */
export function lingerAfter(round: Round, exchange: number): Round {
  const lingered = round.fighters.reduce((now, f) => {
    const current = fighterIn(now, f.id);
    return current ? lingerOn(now, current, exchange) : now;
  }, round);
  // Techniques resting from a use are an exchange nearer ready (`recovery.ts`).
  return recoveredAfter(lingered);
}

/** What the fight screen calls each lingering harm (`game/views/fightGlossary` explains them). */
export const HARM_STATUS: Readonly<Record<AfflictionKind, string>> = {
  burn: 'Burning',
  bleed: 'Bleeding',
  poison: 'Poisoned',
};

/** What the fight screen shows of these on a fighter. */
export function lingeringStatuses(f: PlanFighter): string[] {
  const harms = [...new Set((f.afflictions ?? []).map((a) => HARM_STATUS[a.harm]))];
  return [...(isPinned(f) ? ['Pinned'] : []), ...harms, ...(f.riposte ? ['Ready to answer'] : [])];
}
