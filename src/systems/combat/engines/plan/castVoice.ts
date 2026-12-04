import type { Delivery, Element } from '@/systems/techniques';

import type { CombatTechnique } from '../../contract';
import type { EffortPool } from '../../rules/breath';
import { tagsOf } from '../../rules/tags';
import type { Told } from '../../rules/telling';
import { knowing, told, type Moment } from './fresh';
import { castScenes } from './voiceScenes';

/**
 * Someone using a technique, told by how it reaches the target (its delivery, `tagsOf`), never by
 * its art: a body art thrown is still thrown, so Shuriken Jutsu is let fly, not exploded forward
 * with. Hand signs are told only for a technique worked with them, and an element's own line
 * joins in. Near the end, a line that says a pool is low says the one the technique is paid
 * from (`effortOf`): a body move costs breath, so it never scrapes up chakra.
 */

/** Using a technique the fighter used just now: told as going back to it. */
const CAST_AGAIN = [
  '{a} go{a.es} back to {what}.',
  '{a} reach{a.es} for {what} again.',
  '{a} use{a.s} {what} once more.',
];

/** Lines by how the technique reaches its target, grouped where they read alike. */
const BODY = [
  '{a} launch{a.es} into {what}.',
  '{a} throw{a.s} {a.their} whole weight into {what}.',
  '{a} commit{a.s} everything to {what}.',
];
const CHARGE = [
  '{a} explode{a.s} forward with {what}.',
  '{a} drive{a.s} straight in with {what}.',
  '{a} go{a.es} in hard with {what}.',
];
const WEAPON = [
  '{a} draw{a.s} into {what}.',
  '{a.poss} blade flows into {what}.',
  'Steel flashes as {a} loose{a.s} {what}.',
];
const THROWN = [
  '{a} let{a.s} fly with {what}.',
  '{a.poss} arm whips round, and {what} is in the air.',
  '{a} send{a.s} {what} spinning out.',
];
const BREATH = ['{a} draw{a.s} in a breath and loose{a.s} {what}.', '{a} breathe{a.s} out {what}.'];
const MIND = [
  '{a} fix{a.es} {a.their} eyes on the field and cast{a.s} {what}.',
  '{a} catch{a.es} the eye and let{a.s} {what} unfold.',
  'The air around {a} wavers as {what} takes hold.',
];
/** Through what the target hears: a ringing blow, a drum, a song. */
const SOUND = ['{a} send{a.s} {what} ringing out.', '{what} rings out from {a}.'];
const SEAL = [
  '{a} write{a.s} {what} into the air.',
  '{a} slap{a.s} down a seal for {what}.',
  'Ink and chakra spill from {a.poss} hands into {what}.',
];
const GROUND = [
  '{a} send{a.s} {a.their} chakra down into the ground, and {what} answers.',
  '{a} press{a.es} a palm flat, and {what} comes.',
];
const ABOVE = [
  '{a} look{a.s} up and call{a.s} down {what}.',
  '{a} raise{a.s} a hand, and {what} falls.',
];
const SPREAD = [
  '{a} let{a.s} {what} loose all around.',
  '{a} gather{a.s} {a.themself} and release{a.s} {what}.',
];
/** A hand laid on the target: a seal pressed on, a medic's palm. */
const TOUCH = ['{a} reach{a.es} out with {what}.', '{a.poss} hand comes up with {what} in it.'];
/** Chakra threads or wire, run out from the hands. */
const THREADS = [
  '{a} send{a.s} {what} out along the threads.',
  'Threads run from {a.poss} fingers, and {what} goes with them.',
];
const CALLED = ['{a} call{a.s} up {what}.', '{a} bring{a.s} {what} into the fight.'];
const SELF = ['{a} draw{a.s} {what} around {a.themself}.', '{a} call{a.s} on {what}.'];

const BY_DELIVERY: Readonly<Record<Delivery, readonly string[]>> = {
  strike: BODY,
  grapple: BODY,
  charge: CHARGE,
  weapon: WEAPON,
  thrown: THROWN,
  threads: THREADS,
  placed: SEAL,
  touch: TOUCH,
  breath: BREATH,
  gas: BREATH,
  'eye-contact': MIND,
  sound: SOUND,
  senses: MIND,
  'along-ground': GROUND,
  'from-ground': GROUND,
  'from-above': ABOVE,
  burst: SPREAD,
  field: SPREAD,
  body: CALLED,
  self: SELF,
};

/** A technique worked with hand signs: told as the seals going through. */
const SIGNS = [
  '{a} run{a.s} through the seals for {what}.',
  '{a.poss} hands blur through the seals, and {what} comes.',
  '{a} mould{a.s} chakra into {what}.',
];

/** Deliveries a body carries in itself: a blow, a hold, a charge, a blade, a hand laid on. */
const BODILY: readonly Delivery[] = ['strike', 'grapple', 'charge', 'weapon', 'touch'];
const ANY_BUT_BODILY = (d: Delivery) => !BODILY.includes(d);

/** An element's own line, and the deliveries it can be said of. */
const BY_ELEMENT: Readonly<Record<Element, { line: string; of: (d: Delivery) => boolean }>> = {
  fire: {
    line: '{a} draw{a.s} a deep breath and let{a.s} {what} go.',
    of: (d) => d === 'breath' || d === 'gas',
  },
  water: { line: '{a} pull{a.s} the water up into {what}.', of: ANY_BUT_BODILY },
  lightning: { line: 'Lightning crackles in {a.poss} hand as {what} gathers.', of: () => true },
  wind: { line: '{a} send{a.s} {what} howling out.', of: ANY_BUT_BODILY },
  earth: {
    line: '{a} drive{a.s} {a.their} chakra into the ground, and {what} answers.',
    of: (d) => d === 'from-ground' || d === 'along-ground',
  },
};

function elementLines(t: CombatTechnique, delivery: Delivery): string[] {
  const own = t.element ? BY_ELEMENT[t.element] : null;
  return own?.of(delivery) ? [own.line] : [];
}

/**
 * Someone uses a technique: in the words of how it reaches, its hand signs and its element.
 * `pays` is the pool it is paid from; near the end, only that pool (or health) may be said low.
 */
export function castLine(
  moment: Moment,
  actor: Told,
  t: CombatTechnique,
  pays?: EffortPool,
): string {
  const tags = tagsOf(t);
  const delivery = tags.delivery[0] ?? 'strike';
  const lines = [
    ...BY_DELIVERY[delivery],
    ...(tags.execution.handSigns ? SIGNS : []),
    ...elementLines(t, delivery),
  ];
  const id = `cast-${delivery}${tags.execution.handSigns ? '-signs' : ''}-${t.element ?? 'plain'}`;
  const low = (moment.facts?.low?.[actor.id] ?? []).filter((p) => p === 'health' || p === pays);
  const facts = knowing(moment, { low: { ...moment.facts?.low, [actor.id]: low } });
  const bank = { id, lines, again: CAST_AGAIN, scene: castScenes(t.element) };
  return told(facts, bank, { a: actor, what: t.name });
}
