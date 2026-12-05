import type { TechniqueDef } from '@/systems/techniques';

/**
 * The regime's arts: Yagura's own (the Three-Tails in him, coral and the water mirror) and the
 * loyal houses' (the Kasumi's fog, the Amibari's nets and brands, the Kurage's needles, the
 * Isana's harpoons, the Shiogama's steel). None needs a bloodline, which is the point.
 */
export const REGIME_ARTS: readonly TechniqueDef[] = [
  {
    id: 'water-mirror',
    name: 'Water Style: Water Mirror',
    description:
      'A sheet of water stands up and shows the foe themself, and the reflection fights back.',
    discipline: 'ninjutsu',
    element: 'water',
    needs: { nature: 'water' },
    effects: [
      { verb: 'clone', power: 12, strikes: true, kind: 'water' },
      { verb: 'confuse', power: 10 },
    ],
    chakraCost: 20,
    rank: 'A',
    difficulty: 135,
  },
  {
    id: 'coral-palm',
    name: 'Coral Palm',
    description:
      'Coral blooms from the palm and grows over whatever it touches, setting like stone.',
    discipline: 'ninjutsu',
    element: 'water',
    reach: ['close'],
    effects: [
      { verb: 'pin', power: 18 },
      { verb: 'damage', power: 14 },
    ],
    chakraCost: 18,
    rank: 'A',
    difficulty: 135,
  },
  {
    id: 'three-tails-mirage',
    name: 'Mirage of the Three-Tails',
    description:
      'The beast’s mist rolls out, and everyone in it sees what they fear most walking towards them.',
    discipline: 'genjutsu',
    effects: [
      { verb: 'field', field: 'mist', power: 14 },
      { verb: 'confuse', power: 16 },
    ],
    chakraCost: 20,
    rank: 'A',
    difficulty: 135,
  },
  {
    id: 'three-tails-shell',
    name: 'Shell of the Three-Tails',
    description:
      'A shell of coral and water closes round him for one blow, and opens again somewhere else.',
    discipline: 'ninjutsu',
    element: 'water',
    effects: [{ verb: 'substitute', power: 14 }],
    chakraCost: 12,
    rank: 'B',
    difficulty: 110,
  },
  {
    id: 'hooked-staff-sweep',
    name: 'Hooked Staff Sweep',
    description: 'The hook on the end of the staff catches an ankle or a collar and drags it in.',
    discipline: 'taijutsu',
    reach: ['close', 'mid'],
    effects: [
      { verb: 'damage', power: 16 },
      { verb: 'knock', power: 6, to: 'close' },
    ],
    chakraCost: 8,
    rank: 'B',
    difficulty: 105,
  },
  {
    id: 'three-tails-cloak',
    name: 'Cloak of the Three-Tails',
    description:
      'The beast’s chakra boils up over him like a second skin. It lifts him and eats at him.',
    discipline: 'ninjutsu',
    oncePerFight: true,
    effects: [
      {
        verb: 'empower',
        power: 10,
        boosts: ['ninjutsu', 'strength', 'stamina'],
        healthPerExchange: 4,
      },
    ],
    chakraCost: 24,
    rank: 'A',
    difficulty: 140,
    afterCost: { kind: 'exhaustion', days: 2 },
  },
  {
    id: 'veil-of-the-keepers',
    name: 'Veil of the Keepers',
    description: 'The Kasumi pull the village’s fog down over the fight, and step inside it.',
    discipline: 'genjutsu',
    effects: [
      { verb: 'field', field: 'mist', power: 16 },
      { verb: 'conceal', power: 12 },
    ],
    chakraCost: 16,
    rank: 'B',
    difficulty: 110,
  },
  {
    id: 'drowning-fog',
    name: 'Drowning Fog',
    description: 'The fog fills the lungs, or seems to. The body believes it and forgets to fight.',
    discipline: 'genjutsu',
    reach: ['mid', 'far'],
    effects: [
      { verb: 'confuse', power: 14 },
      { verb: 'daze', power: 8 },
    ],
    chakraCost: 15,
    rank: 'B',
    difficulty: 110,
  },
  {
    id: 'fog-lure',
    name: 'Fog Lure',
    description: 'A lantern glimmers in the mist where nobody is standing, and the eye follows it.',
    discipline: 'genjutsu',
    effects: [{ verb: 'confuse', power: 10 }],
    chakraCost: 9,
    rank: 'C',
    difficulty: 75,
    // "eye" in its words is not how it reaches.
    tags: { delivery: ['senses'] },
  },
  {
    id: 'sealing-net',
    name: 'Sealing Net',
    description: 'A net woven with seals in every knot. It holds the body, and the chakra with it.',
    discipline: 'fuuinjutsu',
    reach: ['close', 'mid'],
    effects: [
      { verb: 'pin', power: 16 },
      { verb: 'seal', power: 10 },
    ],
    chakraCost: 16,
    rank: 'B',
    difficulty: 110,
  },
  {
    id: 'register-brand',
    name: 'Register Brand',
    description:
      'A seal pressed into the skin, the same mark the Register uses. While it burns, no jutsu comes.',
    discipline: 'fuuinjutsu',
    reach: ['close'],
    effects: [{ verb: 'seal', power: 16 }],
    chakraCost: 14,
    rank: 'B',
    difficulty: 110,
  },
  {
    id: 'weighted-net-cast',
    name: 'Weighted Net Cast',
    description: 'A fisherman’s throw, a lead-weighted net, laid where the foe will step.',
    discipline: 'fuuinjutsu',
    effects: [{ verb: 'trap', power: 12, dazes: true }],
    chakraCost: 9,
    rank: 'C',
    difficulty: 75,
  },
  {
    id: 'jellyfish-senbon',
    name: 'Jellyfish Senbon',
    description: 'Clear needles, thin as a jellyfish’s threads, tipped with its sting.',
    discipline: 'taijutsu',
    // Needles thrown, however thin.
    tags: { delivery: ['thrown'] },
    reach: ['close', 'mid'],
    accuracy: 'sure',
    effects: [
      { verb: 'damage', power: 12, hits: 3 },
      { verb: 'afflict', power: 8, harm: 'poison' },
    ],
    chakraCost: 10,
    rank: 'B',
    difficulty: 105,
  },
  {
    id: 'false-death-needle',
    name: 'False Death Needle',
    description:
      'A needle in the neck at just the right point. The body drops as if dead, and stays down.',
    discipline: 'taijutsu',
    reach: ['close', 'mid'],
    accuracy: 'sure',
    effects: [{ verb: 'daze', power: 16 }],
    chakraCost: 10,
    rank: 'B',
    difficulty: 105,
    // Steel thrown by hand: its damage and aim go by the throw (`rules/throws.ts`).
    tags: { delivery: ['thrown'] },
  },
  {
    id: 'harpoon-throw',
    name: 'Harpoon Throw',
    description:
      'A whaler’s iron on a rope, thrown from the shoulder and hauled back in with whoever it hit.',
    discipline: 'taijutsu',
    reach: ['mid', 'far'],
    effects: [
      { verb: 'damage', power: 18 },
      { verb: 'knock', power: 8, to: 'close' },
    ],
    chakraCost: 10,
    rank: 'B',
    difficulty: 105,
    // Steel thrown by hand: its damage and aim go by the throw (`rules/throws.ts`).
    tags: { delivery: ['thrown'] },
  },
  {
    id: 'breaker-fist',
    name: 'Breaker Fist',
    description:
      'The blow the Isana use to stun a whale at the side of the boat. A guard doesn’t help.',
    discipline: 'taijutsu',
    reach: ['close'],
    effects: [
      { verb: 'damage', power: 14 },
      { verb: 'break', power: 8 },
    ],
    chakraCost: 7,
    rank: 'C',
    difficulty: 75,
  },
  {
    id: 'salt-kiln-edge',
    name: 'Salt-Kiln Edge',
    description: 'A cut from a blade quenched in brine. The wound won’t close.',
    discipline: 'kenjutsu',
    needs: { weapon: 'blade' },
    effects: [
      { verb: 'damage', power: 16 },
      { verb: 'afflict', power: 8, harm: 'bleed' },
    ],
    chakraCost: 11,
    rank: 'B',
    difficulty: 105,
  },
  {
    id: 'tempered-guard',
    name: 'Tempered Guard',
    description:
      'The smith’s guard holds the blade flat and still, then turns it into the blow at the last moment.',
    discipline: 'kenjutsu',
    needs: { weapon: 'blade' },
    reach: ['close'],
    effects: [{ verb: 'counter', power: 18 }],
    chakraCost: 9,
    rank: 'B',
    difficulty: 105,
  },
];
