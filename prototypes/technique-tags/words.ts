import type { Delivery, Discipline } from '@/systems/techniques';
import { deliverySuitsArt } from '@/systems/techniques';

/**
 * A suggester, never a rule: the words in a technique's name and description that hint at how it
 * reaches, checked in this order. The fight used to read delivery from these; it no longer does
 * (`docs/design/delivery-tags-plan.md`). They are kept here only to point a person at a written
 * delivery worth a second look, and they mislead often ("a palm that rings like a bell").
 */
export const WORDS: readonly (readonly [Delivery, RegExp])[] = [
  ['gas', /\b(gas|smoke|poison(ed)? (mist|cloud)|fumes|spores)\b/i],
  ['sound', /\b(sound|flute|bell|song|sing|chime|drum|ring(ing|s)?|hear|ears?)\b/i],
  ['eye-contact', /\b(eyes?|gaze|look|stare|glance|sharingan|mangeky)/i],
  ['threads', /\b(threads?|wires?|strings?|chains?)\b/i],
  [
    'touch',
    /\b(palm on|slap|lays? a hand|touch|struck into|driven into the (belly|body|chest)|fingertips?|press(es)? (a )?seal)\b/i,
  ],
  [
    'grapple',
    /\b(caught and lifted|lifts? (him|her|them|the foe)|grab|grapple|suplex|seize|loads? them|over (your|the|their) (hip|shoulder)|turns? the hip|takes? the arm|hauls? them up)/i,
  ],
  ['charge', /\b(charge|rush(es)? (in|forward)|drives? forward|lunge)\b/i],
  ['along-ground', /\bshadow\b/i],
  ['thrown', /\b(hurl|fling|volley|shuriken|kunai|senbon|needles?|arrows?|harpoon|throw(s|n)?)\b/i],
  ['from-above', /\b(from above|overhead|sky|falls? (on|from)|meteor|rain(s)? down|dropped)\b/i],
  [
    'from-ground',
    /\b(ground|earth|soil|roots?|trees?|trunks?|branches|wood|sand|floor|underfoot|beneath|below)\b/i,
  ],
  [
    'burst',
    /\b(every direction|all directions|around (him|her|them|the user)|repel|push(es)? away)\b/i,
  ],
  ['breath', /\b(breath|breathe|exhale|spit|mouth|blows? out)\b/i],
  ['placed', /\b(tag|mine|trap|planted|laid|set (on|in|into))\b/i],
];

interface Said {
  readonly name: string;
  readonly description: string;
  readonly discipline: Discipline;
}

/** What a technique's words hint at, among the ways that suit its art; null when they say nothing. */
export function suggestDelivery(t: Said): Delivery | null {
  const text = `${t.name}. ${t.description}`;
  const hint = WORDS.find(([delivery, words]) => words.test(text) && suits(t, delivery));
  return hint?.[0] ?? null;
}

function suits(t: Said, delivery: Delivery): boolean {
  // A body art's thrown steel is always written; its words ("a shoulder throw") never say so.
  const bodyArt = t.discipline === 'taijutsu' || t.discipline === 'kenjutsu';
  return deliverySuitsArt(t.discipline, delivery) && !(delivery === 'thrown' && bodyArt);
}
