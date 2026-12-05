import type { TechniqueDef } from '@/systems/techniques';

import { look } from '../../../../look';
import { statLine } from '../../../../statLine';
import type { PersonDef } from '../../../../types';

import { sunaFighter } from './fighter';

/**
 * The Kazekage's house, versus only until the Sand is in the world (`ContentPack.duelists`):
 * Gaara with his gourd of sand, the Fourth Kazekage's gold dust and the Third Kazekage's iron
 * sand. The house is part priest by blood and keeps to refined dust; Gaara's plain sand is the
 * priests', and the Sand has never forgiven him for it. Their techniques spend dust from a full store (`PersonArsenal.dust`); Gaara's wall
 * draws more up. None of them is shielded on his own: that comes later, with tailed beasts.
 */

export const SUNA_DUST_TECHNIQUES: readonly TechniqueDef[] = [
  {
    id: 'sand-shuriken',
    name: 'Sand Shuriken',
    description: 'Sand packed hard into stars and thrown in a spread.',
    discipline: 'ninjutsu',
    effects: [{ verb: 'damage', power: 16, hits: 3 }],
    chakraCost: 8,
    dustCost: 25,
    rank: 'B',
    difficulty: 100,
  },
  {
    id: 'sand-coffin',
    name: 'Sand Coffin',
    description: 'Sand pours over a foe and closes on them, held shut by his hand.',
    discipline: 'ninjutsu',
    effects: [{ verb: 'pin', power: 18, channelled: true }],
    chakraCost: 14,
    dustCost: 40,
    rank: 'A',
    difficulty: 140,
    tags: { delivery: ['from-ground'], lands: ['bound'], catches: 'whole' },
  },
  {
    id: 'sand-burial',
    name: 'Sand Burial',
    description: 'He closes his fist, and the sand closes with it.',
    discipline: 'ninjutsu',
    effects: [{ verb: 'damage', power: 30 }],
    chakraCost: 16,
    dustCost: 40,
    rank: 'A',
    difficulty: 140,
    tags: {
      delivery: ['from-ground'],
      lands: ['crushed'],
      catches: 'whole',
      execution: { follows: 'sand-coffin' },
    },
  },
  {
    id: 'sand-wall',
    name: 'Sand Wall',
    description: 'Sand surges up out of the ground into a wall between him and the blow.',
    discipline: 'ninjutsu',
    effects: [{ verb: 'substitute', power: 14 }],
    chakraCost: 10,
    dustDraw: 60,
    rank: 'B',
    difficulty: 110,
  },
  {
    id: 'sand-tsunami',
    name: 'Quicksand Waterfall Flow',
    description: 'All the sand there is, rising in a wave over the field.',
    discipline: 'ninjutsu',
    effects: [{ verb: 'area', power: 26, size: 'wide' }],
    chakraCost: 30,
    dustCost: 90,
    rank: 'S',
    difficulty: 180,
  },
  {
    id: 'gold-dust-wave',
    name: 'Gold Dust Wave',
    description: 'A heavy wall of gold rolls over everything in front of him.',
    discipline: 'ninjutsu',
    effects: [{ verb: 'area', power: 20, size: 'small' }],
    chakraCost: 18,
    dustCost: 60,
    rank: 'A',
    difficulty: 140,
  },
  {
    id: 'gold-dust-grip',
    name: 'Gold Dust Grip',
    description: 'Gold settles over a foe and sets, too heavy to move under.',
    discipline: 'ninjutsu',
    effects: [{ verb: 'pin', power: 20 }],
    chakraCost: 14,
    dustCost: 40,
    rank: 'A',
    difficulty: 140,
  },
  {
    id: 'gold-dust-hammer',
    name: 'Gold Dust Hammer',
    description: 'Gold pressed into a fist the size of a man and swung.',
    discipline: 'ninjutsu',
    effects: [{ verb: 'damage', power: 22 }],
    chakraCost: 10,
    dustCost: 30,
    rank: 'B',
    difficulty: 110,
  },
  {
    id: 'iron-sand-drizzle',
    name: 'Iron Sand Drizzle',
    description: 'Black needles of iron sand rain over the whole field.',
    discipline: 'ninjutsu',
    effects: [{ verb: 'area', power: 24, size: 'wide' }],
    chakraCost: 26,
    dustCost: 80,
    rank: 'S',
    difficulty: 180,
  },
  {
    id: 'iron-sand-spikes',
    name: 'Iron Sand Spikes',
    description: 'Iron sand thrown out in a spray of spikes.',
    discipline: 'ninjutsu',
    effects: [{ verb: 'damage', power: 20, hits: 3 }],
    chakraCost: 12,
    dustCost: 35,
    rank: 'A',
    difficulty: 130,
  },
  {
    id: 'iron-sand-assault',
    name: 'Iron Sand Gathering Assault',
    description: 'All of the iron sand, gathered into one weight and driven at a foe.',
    discipline: 'ninjutsu',
    effects: [{ verb: 'damage', power: 28 }],
    chakraCost: 16,
    dustCost: 50,
    rank: 'A',
    difficulty: 140,
    // "sand" in its words is not how it reaches.
    tags: { delivery: ['thrown'] },
  },
];

export const GAARA: PersonDef = sunaFighter({
  id: 'gaara',
  name: 'Gaara',
  familyName: 'of the Sands',
  pronouns: 'he',
  clanId: 'sabaku',
  role: 'genin',
  title: 'Genin',
  rank: 'genin',
  // As at the Chūnin Exams: a genin with a tailed beast in him. His ninjutsu is all sand, and
  // the sand does the moving.
  stats: statLine(8, {
    strength: 6,
    speed: 9,
    stamina: 10,
    reserves: 36,
    chakraControl: 22,
    intellect: 12,
    perception: 14,
    willpower: 20,
    taijutsu: 3,
    ninjutsu: 30,
    genjutsu: 4,
    kenjutsu: 2,
    fuuinjutsu: 4,
  }),
  traitIds: ['proud', 'focused'],
  appearance: look(
    'short',
    { hair: '#b8322c', eyes: '#5f9b8a', skin: '#f3d2b3', outfit: '#8a5a3a' },
    'belt',
    { expression: 'calm' },
  ),
  specialty: 'ninjutsu',
  bio: 'Carries a gourd of sand on his back and never seems to move. The sand does it for him. Shukaku is sealed in him, and he does not sleep, in case it wakes.',
  arsenal: {
    techniqueIds: ['sand-shuriken', 'sand-coffin', 'sand-burial', 'sand-wall', 'sand-tsunami'],
    dust: 'sand',
    // The great gourd holds more than an ordinary vessel; he grinds more from the ground.
    dustVessel: 300,
    // Shukaku's sand rises to shield him without his asking.
    perks: ['shield'],
  },
});

export const RASA: PersonDef = sunaFighter({
  id: 'rasa',
  name: 'Rasa',
  familyName: 'of the Sands',
  pronouns: 'he',
  clanId: 'sabaku',
  title: 'Fourth Kazekage',
  rank: 'kage',
  stats: statLine(16, {
    strength: 14,
    speed: 15,
    reserves: 30,
    chakraControl: 30,
    intellect: 22,
    willpower: 22,
    taijutsu: 18,
    ninjutsu: 44,
    genjutsu: 14,
    kenjutsu: 10,
    fuuinjutsu: 18,
  }),
  traitIds: ['proud', 'cunning'],
  appearance: look(
    'short',
    { hair: '#7a4a2a', eyes: '#3a3632', skin: '#e2b48c', outfit: '#e8e0d0' },
    'forehead',
    { expression: 'stern' },
  ),
  specialty: 'ninjutsu',
  bio: 'The gold dust he fights with is the same gold the Sand pays its debts in.',
  arsenal: {
    techniqueIds: ['gold-dust-wave', 'gold-dust-grip', 'gold-dust-hammer'],
    dust: 'gold-dust',
  },
});

export const THIRD_KAZEKAGE: PersonDef = sunaFighter({
  id: 'third-kazekage',
  name: 'Third Kazekage',
  familyName: '',
  pronouns: 'he',
  clanId: 'sabaku',
  title: 'Third Kazekage',
  rank: 'kage',
  stats: statLine(16, {
    strength: 14,
    speed: 15,
    reserves: 34,
    chakraControl: 46,
    intellect: 22,
    perception: 24,
    willpower: 24,
    taijutsu: 20,
    ninjutsu: 50,
    genjutsu: 14,
    kenjutsu: 10,
    fuuinjutsu: 18,
  }),
  traitIds: ['calm', 'proud'],
  appearance: look(
    'long',
    { hair: '#2a1d14', eyes: '#2a1d14', skin: '#e2b48c', outfit: '#3a3632' },
    'forehead',
  ),
  specialty: 'ninjutsu',
  bio: 'The strongest Kazekage there ever was, they say, and the iron sand was the reason.',
  arsenal: {
    techniqueIds: ['iron-sand-drizzle', 'iron-sand-spikes', 'iron-sand-assault'],
    dust: 'iron-sand',
  },
});
