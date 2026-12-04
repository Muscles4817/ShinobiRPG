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
const CALLED = ['{a} call{a.s} up {what}.', '{a} bring{a.s} {what} into the fight.'];
const SELF = ['{a} draw{a.s} {what} around {a.themself}.', '{a} call{a.s} on {what}.'];

const BY_DELIVERY: Readonly<Record<Delivery, readonly string[]>> = {
  strike: BODY,
  grapple: BODY,
  charge: CHARGE,
  weapon: WEAPON,
  thrown: THROWN,
  threads: THROWN,
  placed: SEAL,
  touch: SEAL,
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

const BY_ELEMENT: Readonly<Record<Element, string>> = {
  fire: '{a} draw{a.s} a deep breath and let{a.s} {what} go.',
  water: '{a} pull{a.s} the water up into {what}.',
  lightning: 'Lightning crackles in {a.poss} hand as {what} gathers.',
  wind: '{a} send{a.s} {what} howling out.',
  earth: '{a} drive{a.s} {a.their} chakra into the ground, and {what} answers.',
};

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
    ...(t.element ? [BY_ELEMENT[t.element]] : []),
  ];
  const id = `cast-${delivery}${tags.execution.handSigns ? '-signs' : ''}-${t.element ?? 'plain'}`;
  const low = (moment.facts?.low?.[actor.id] ?? []).filter((p) => p === 'health' || p === pays);
  const facts = knowing(moment, { low: { ...moment.facts?.low, [actor.id]: low } });
  const bank = { id, lines, again: CAST_AGAIN, scene: castScenes(t.element) };
  return told(facts, bank, { a: actor, what: t.name });
}
