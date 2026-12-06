import type { TechniqueDef } from '@/systems/techniques';

/**
 * Wind and lightning beyond the first ladder (the rest of `elementVariants.ts`): wind that bleeds,
 * lightning that snares and splits. The heaviest need the nature itself.
 */
export const WIND_LIGHTNING_VARIANTS: readonly TechniqueDef[] = [
  {
    id: 'reed-whistle',
    name: 'Reed Whistle',
    description:
      'Two thin cuts of air that sing like reeds as they pass and leave the skin open behind them.',
    discipline: 'ninjutsu',
    element: 'wind',
    effects: [
      { verb: 'damage', power: 10, hits: 2 },
      { verb: 'afflict', power: 5, harm: 'bleed' },
    ],
    chakraCost: 8,
    rank: 'D',
    difficulty: 55,
    // "sing" in its words is not how it reaches.
    tags: { delivery: ['thrown'] },
  },
  {
    id: 'kite-string-blades',
    name: 'Kite-String Blades',
    description:
      'A fan of wind blades let out on a long line like festival kites, each one cutting in from its own angle.',
    discipline: 'ninjutsu',
    element: 'wind',
    reach: ['mid', 'far'],
    effects: [{ verb: 'damage', power: 15, hits: 3 }],
    chakraCost: 12,
    rank: 'C',
    difficulty: 85,
    tags: { delivery: ['threads'] },
  },
  {
    id: 'sickle-gale',
    name: 'Sickle Gale',
    description:
      'A curved wind as sharp as a harvest sickle that goes through armour and leaves wounds slow to close.',
    discipline: 'ninjutsu',
    element: 'wind',
    effects: [
      { verb: 'damage', power: 20 },
      { verb: 'afflict', power: 8, harm: 'bleed' },
    ],
    chakraCost: 18,
    rank: 'B',
    needs: { nature: 'wind' },
    difficulty: 115,
    tags: { delivery: ['thrown'] },
  },
  {
    id: 'twin-cyclone',
    name: 'Twin Cyclone',
    description:
      'Two whirlwinds turned against each other around the target, which grind anything caught between them.',
    discipline: 'ninjutsu',
    element: 'wind',
    accuracy: 'sure',
    effects: [{ verb: 'damage', power: 26, hits: 2 }],
    chakraCost: 30,
    rank: 'A',
    needs: { nature: 'wind', control: 'B' },
    difficulty: 145,
    tags: { delivery: ['thrown'] },
  },
  {
    id: 'spark-snare',
    name: 'Spark Snare',
    description:
      'A net of crackling threads cast over the legs that locks the muscles until the charge runs out.',
    discipline: 'ninjutsu',
    element: 'lightning',
    accuracy: 'sure',
    effects: [
      { verb: 'damage', power: 6 },
      { verb: 'pin', power: 9 },
    ],
    chakraCost: 9,
    rank: 'D',
    difficulty: 60,
    tags: { delivery: ['threads'] },
  },
  {
    id: 'storm-lance',
    name: 'Storm Lance',
    description:
      'Lightning drawn out into a long spear and thrown, quicker across the field than any eye can follow.',
    discipline: 'ninjutsu',
    element: 'lightning',
    reach: ['mid', 'far'],
    accuracy: 'sure',
    effects: [{ verb: 'damage', power: 18 }],
    chakraCost: 13,
    rank: 'C',
    needs: { control: 'D' },
    difficulty: 85,
    tags: { delivery: ['thrown'] },
  },
  {
    id: 'forked-lightning',
    name: 'Forked Lightning',
    description:
      'One bolt let go that splits and splits again, finding everyone on the far side of the field.',
    discipline: 'ninjutsu',
    element: 'lightning',
    effects: [
      { verb: 'area', power: 14, size: 'wide' },
      { verb: 'daze', power: 6 },
    ],
    chakraCost: 18,
    rank: 'B',
    needs: { nature: 'lightning' },
    difficulty: 115,
    tags: { delivery: ['thrown'] },
  },
  {
    id: 'sky-splitter',
    name: 'Sky-Splitter',
    description:
      'The whole charge of a storm called down in one stroke on one head, sure as the bolt that finds the temple spire.',
    discipline: 'ninjutsu',
    element: 'lightning',
    accuracy: 'sure',
    effects: [
      { verb: 'damage', power: 28 },
      { verb: 'daze', power: 8 },
    ],
    chakraCost: 30,
    rank: 'A',
    needs: { nature: 'lightning', control: 'B' },
    difficulty: 145,
    // "charge" in its words is not how it reaches.
    tags: { delivery: ['from-above'] },
  },
];
