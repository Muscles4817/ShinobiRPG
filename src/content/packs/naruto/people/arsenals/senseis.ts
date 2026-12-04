import type { PersonArsenal } from '../../../../types';

/** How the senseis fight: their canon techniques, each used once their grades reach it. */

/** How the village's own fight: their canon techniques (all learnable in the pack) in place of a generic kit. */

/** The Sharingan reads every foe, sees each move coming and copies what it watches; the rest is what the Copy Ninja fights with in canon. */
export const KAKASHI_ARSENAL: PersonArsenal = {
  techniqueIds: [
    'lightning-blade',
    'lightning-hound',
    'lightning-clone',
    'water-dragon-bullet',
    'great-waterfall',
    'water-wall',
    'earth-flow-wall',
    'headhunter',
    'summoning-ninken',
    'shadow-clone',
    'substitution-jutsu',
    'body-flicker',
    'hell-viewing',
    'thousand-years-of-death',
    'area-scanning',
    'hiding-like-a-mole',
    'water-clone',
    'water-shark-bullet',
    'peregrine-falcon-drop',
    'lightning-transmission',
    'rending-drill-fang',
    'earth-wave',
    'multiple-earth-wall',
    'rasengan',
    'evil-sealing-method',
  ],
  perks: ['insight'],
  // The Sharingan stays under his headband until the fight calls for it: it drains him.
  veiled: ['foresight', 'mimicry'],
};

/**
 * His canon trench-knife jutsu (wind chakra flowed through the blades) and Burning Ash. The
 * knives are knuckles in hand, so the sword art of Chakra Flow is no part of his kit.
 */
export const ASUMA_ARSENAL: PersonArsenal = {
  techniqueIds: [
    'flying-swallow',
    'chakra-blade-straight-line',
    'verdant-mountain-gale',
    'ash-pile-burning',
    'substitution-jutsu',
    'dust-cloud',
    'thousand-armed-murder',
  ],
  gearIds: ['trench-knives'],
};

/** The Strong Fist as Guy fought with it in Part I: the kicks, the Lotuses and the first gates. */
export const GUY_ARSENAL: PersonArsenal = {
  techniqueIds: [
    'leaf-whirlwind',
    'leaf-gale',
    'dynamic-entry',
    'shadow-dancing-leaf',
    'leaf-hurricane',
    'leaf-strong-whirlwind',
    'gate-of-opening',
    'gate-of-life',
    'gate-of-limit',
    'gate-of-view',
    'gate-of-wonder',
    'front-lotus',
    'reverse-lotus',
    'intersection-method',
    'leaf-rock-destroying-rise',
    'dynamic-action',
    'leaf-coiling-wind',
    'leaf-great-flash',
    'leaf-gust',
    'morning-peacock',
    'daytime-tiger',
    'adamantine-strength-whirlwind',
    'little-toe-attack',
    'evening-elephant',
    'eight-gates-released',
    'night-guy',
  ],
};

/** Snakes from the sleeve, and the fire and illusion she uses in the anime. */
export const ANKO_ARSENAL: PersonArsenal = {
  techniqueIds: [
    'hidden-shadow-snake-hands',
    'dragon-fire',
    'sly-mind-affect',
    'substitution-jutsu',
    'many-snake-hands',
    'snake-clone',
    'twin-snakes-mutual-death',
  ],
};

/** Illusions that bind, and the ways she slips out of sight. */
export const KURENAI_ARSENAL: PersonArsenal = {
  techniqueIds: [
    'tree-binding-death',
    'string-bean-binding',
    'flower-petal-escape',
    'hiding-in-surface',
    'chakra-sensing',
    'substitution-jutsu',
  ],
};
