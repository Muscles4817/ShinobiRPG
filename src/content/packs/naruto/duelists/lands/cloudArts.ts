import type { TechniqueDef } from '@/systems/techniques';

/**
 * The Cloud's arts: the Raikage's lightning armour and the wrestling throws he and his brother
 * share, the Eight-Tails' and the Two-Tails' power, Darui's black lightning and storm, C's
 * flash, and the village's sword style.
 */
export const CLOUD_ARTS: readonly TechniqueDef[] = [
  {
    id: 'lightning-release-armour',
    name: 'Lightning Release Armour',
    description:
      'Lightning runs over the whole body and through the nerves. It hardens every blow taken and quickens every one thrown.',
    discipline: 'ninjutsu',
    element: 'lightning',
    needs: { nature: 'lightning', minReserves: 20 },
    effects: [
      { verb: 'shroud', power: 18, kind: 'lightning' },
      { verb: 'counter', power: 12 },
    ],
    chakraCost: 24,
    rank: 'A',
    difficulty: 140,
  },
  {
    id: 'lariat',
    name: 'Lariat',
    description: 'A charge and a straight arm across the throat, thrown with the whole body.',
    discipline: 'taijutsu',
    reach: ['close', 'mid'],
    effects: [
      { verb: 'move', power: 8, to: 'close' },
      { verb: 'damage', power: 26 },
      { verb: 'knock', power: 8, to: 'mid' },
    ],
    chakraCost: 14,
    rank: 'A',
    difficulty: 135,
  },
  {
    id: 'liger-bomb',
    name: 'Liger Bomb',
    description:
      'The foe is caught and lifted overhead, then driven into the ground hard enough to crater it.',
    discipline: 'taijutsu',
    reach: ['close'],
    effects: [
      { verb: 'damage', power: 28 },
      { verb: 'daze', power: 10 },
    ],
    chakraCost: 14,
    rank: 'A',
    difficulty: 135,
    tags: { delivery: ['grapple'], lands: ['slammed', 'stunned'], needs: ['liftable'] },
  },
  {
    id: 'hell-stab',
    name: 'Lightning Release: Hell Stab',
    description:
      'Four fingers held straight and sheathed in lightning, driven through like a spear.',
    discipline: 'taijutsu',
    element: 'lightning',
    reach: ['close'],
    needs: { nature: 'lightning' },
    effects: [{ verb: 'damage', power: 30 }],
    chakraCost: 18,
    rank: 'S',
    difficulty: 170,
  },
  {
    id: 'eight-tails-cloak',
    name: 'Cloak of the Eight-Tails',
    description:
      'The Eight-Tails lends its chakra, and its horns and tails rise over its partner in a red-black shroud.',
    discipline: 'ninjutsu',
    oncePerFight: true,
    effects: [
      {
        verb: 'empower',
        power: 12,
        boosts: ['strength', 'stamina', 'taijutsu', 'ninjutsu'],
        healthPerExchange: 3,
      },
    ],
    chakraCost: 24,
    rank: 'A',
    difficulty: 140,
    afterCost: { kind: 'exhaustion', days: 2 },
  },
  {
    id: 'eight-tails-beast-ball',
    name: 'Tailed Beast Ball',
    description:
      'The beast’s chakra gathered into a black sphere and swallowed, then breathed out as a blast that levels the ground.',
    discipline: 'ninjutsu',
    oncePerFight: true,
    reach: ['mid', 'far'],
    effects: [{ verb: 'area', power: 40, size: 'vast' }],
    chakraCost: 45,
    rank: 'S',
    difficulty: 180,
    afterCost: { kind: 'exhaustion', days: 3 },
    // "ground" in its words is not how it reaches.
    tags: { delivery: ['breath'] },
  },
  {
    id: 'octopus-ink',
    name: 'Eight-Tails: Ink Creation',
    description: 'A gout of the octopus’s ink blots out the field, and him in it.',
    discipline: 'ninjutsu',
    effects: [
      { verb: 'field', field: 'smoke', power: 14 },
      { verb: 'conceal', power: 10 },
    ],
    chakraCost: 14,
    rank: 'B',
    difficulty: 110,
  },
  {
    id: 'octopus-clone',
    name: 'Octopus Clone',
    description: 'What they caught was a severed tentacle. He was never there.',
    discipline: 'ninjutsu',
    effects: [{ verb: 'substitute', power: 16 }],
    chakraCost: 14,
    rank: 'A',
    difficulty: 130,
  },
  {
    id: 'two-tails-cloak',
    name: 'Cloak of the Two-Tails',
    description: 'Blue flame wraps her like a cat’s pelt, and she moves like one.',
    discipline: 'ninjutsu',
    oncePerFight: true,
    effects: [
      {
        verb: 'empower',
        power: 10,
        boosts: ['speed', 'taijutsu', 'ninjutsu'],
        healthPerExchange: 3,
      },
    ],
    chakraCost: 22,
    rank: 'A',
    difficulty: 135,
    afterCost: { kind: 'exhaustion', days: 2 },
  },
  {
    id: 'cat-claws',
    name: 'Two-Tails: Cat Claws',
    description: 'Claws of blue fire grown from the fingertips, raked across in a pounce.',
    discipline: 'taijutsu',
    element: 'fire',
    reach: ['close'],
    effects: [
      { verb: 'damage', power: 18, hits: 2 },
      { verb: 'afflict', power: 8, harm: 'burn' },
    ],
    chakraCost: 14,
    rank: 'B',
    difficulty: 110,
    // "fingertips" in its words is not how it reaches.
    tags: { delivery: ['strike'] },
  },
  {
    id: 'two-tails-blue-fire',
    name: 'Two-Tails: Blue Flame',
    description:
      'A rush of the Two-Tails’ ghost fire. It burns cold blue, and it burns all the same.',
    discipline: 'ninjutsu',
    element: 'fire',
    reach: ['mid', 'far'],
    effects: [
      { verb: 'area', power: 22, size: 'wide' },
      { verb: 'afflict', power: 8, harm: 'burn' },
    ],
    chakraCost: 22,
    rank: 'A',
    difficulty: 135,
  },
  {
    id: 'black-panther',
    name: 'Lightning Release: Black Panther',
    description:
      'Black lightning in the shape of a great cat, loosed from the hand to run them down.',
    discipline: 'ninjutsu',
    element: 'lightning',
    accuracy: 'sure',
    needs: { nature: 'lightning' },
    effects: [
      { verb: 'damage', power: 26 },
      { verb: 'daze', power: 10 },
    ],
    chakraCost: 22,
    rank: 'A',
    difficulty: 140,
  },
  {
    id: 'laser-circus',
    name: 'Storm Release: Laser Circus',
    description:
      'Beams of storm light fan out from the hands and bend after the target wherever it goes.',
    discipline: 'ninjutsu',
    element: 'lightning',
    accuracy: 'sure',
    reach: ['mid', 'far'],
    effects: [{ verb: 'damage', power: 28, hits: 5 }],
    chakraCost: 24,
    rank: 'A',
    difficulty: 145,
  },
  {
    id: 'flash-pillar',
    name: 'Lightning Release: Flash Pillar',
    description:
      'A burst of light from the hands, bright enough to leave everyone facing it blind.',
    discipline: 'ninjutsu',
    element: 'lightning',
    effects: [
      { verb: 'daze', power: 12 },
      { verb: 'confuse', power: 8 },
    ],
    chakraCost: 14,
    rank: 'B',
    difficulty: 110,
  },
  {
    id: 'cloud-front-beheading',
    name: 'Cloud-Style Front Beheading',
    description: 'The Cloud’s sword style: a leap and a cut straight down from overhead.',
    discipline: 'kenjutsu',
    needs: { weapon: 'blade' },
    // The leap carries it, as Moonfall Slash's does: it falls on a foe at mid as well.
    reach: ['close', 'mid'],
    effects: [{ verb: 'damage', power: 18 }],
    chakraCost: 8,
    rank: 'C',
    difficulty: 85,
  },
];
