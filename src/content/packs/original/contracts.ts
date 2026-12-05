import type { TechniqueDef } from '@/systems/techniques';

import type { ContractDef } from '../../contracts';
import { statLine } from '../../statLine';

/**
 * The original pack's summoning contract: the salamanders who sleep in the coals of the old
 * kilns above the falls, signed at the end of the Cold Kilns job.
 */

/** What the salamanders fight with, and the techniques that call them. */
export const CONTRACT_TECHNIQUES: readonly TechniqueDef[] = [
  {
    id: 'summon-kiln-newt',
    name: 'Summoning: Kiln Newt',
    description:
      'A palm to the ground and a puff of hot smoke, and out comes a newt no bigger than a dog.',
    discipline: 'ninjutsu',
    effects: [{ verb: 'summon', power: 1, call: 'kiln-newt' }],
    chakraCost: 8,
    rank: 'D',
    difficulty: 40,
  },
  {
    id: 'summon-ember-salamander',
    name: 'Summoning: Ember Salamander',
    description: 'Blood on the seal, and a salamander the size of an ox crawls out of the smoke.',
    discipline: 'ninjutsu',
    effects: [{ verb: 'summon', power: 1, call: 'ember-salamander' }],
    chakraCost: 16,
    rank: 'C',
    difficulty: 70,
  },
  {
    id: 'summon-kiln-mother',
    name: 'Summoning: The Kiln Mother',
    description:
      'An offering in the coals, and the oldest of them heaves up, red-hot to the gills.',
    discipline: 'ninjutsu',
    effects: [{ verb: 'summon', power: 1, call: 'kiln-mother' }],
    chakraCost: 30,
    rank: 'B',
    difficulty: 110,
  },
  {
    id: 'summon-undercroft-rat',
    name: 'Summoning: Undercroft Rat',
    description: 'A smear of blood on a cellar stone, and a thing with yellow teeth comes up.',
    discipline: 'ninjutsu',
    effects: [{ verb: 'summon', power: 1, call: 'undercroft-rat' }],
    chakraCost: 8,
    rank: 'D',
    difficulty: 40,
  },
  {
    id: 'rat-bite',
    name: 'Gnawing Bite',
    description: 'A rat as big as a dog, going for the ankles.',
    discipline: 'taijutsu',
    effects: [{ verb: 'damage', power: 9 }],
    chakraCost: 2,
    rank: 'E',
    difficulty: 20,
  },
  {
    id: 'ember-spit',
    name: 'Ember Spit',
    description: 'A gob of burning slag, spat from across the yard.',
    discipline: 'ninjutsu',
    element: 'fire',
    reach: ['close', 'mid'],
    effects: [{ verb: 'damage', power: 10 }],
    chakraCost: 3,
    rank: 'E',
    difficulty: 20,
  },
  {
    id: 'coal-crush',
    name: 'Coal Crush',
    description: 'A heavy, hot body brought down on whoever is underneath.',
    discipline: 'taijutsu',
    effects: [{ verb: 'damage', power: 16 }],
    chakraCost: 4,
    rank: 'D',
    difficulty: 40,
  },
  {
    id: 'kiln-breath',
    name: 'Kiln Breath',
    description: 'The heat of a whole kiln opened at once, across everyone in front of her.',
    discipline: 'ninjutsu',
    element: 'fire',
    effects: [{ verb: 'area', power: 18, size: 'wide' }],
    chakraCost: 12,
    rank: 'B',
    difficulty: 100,
  },
  {
    id: 'kiln-calm',
    name: 'Kiln Calm',
    description:
      'Sit down in the heat with a newt of the old kilns in your lap and breathe it in until the blood runs like glaze. Nothing hurts, for a while.',
    discipline: 'ninjutsu',
    // The salamanders' heat, drawn in through the smallest of them, out beside you.
    needsCalls: ['kiln-newt'],
    effects: [
      {
        verb: 'empower',
        power: 1,
        boosts: ['stamina', 'willpower', 'chakraControl', 'ninjutsu'],
        opens: { ladder: 'kiln', step: 1 },
        still: true,
      },
    ],
    chakraCost: 18,
    rank: 'B',
    difficulty: 115,
  },
  {
    id: 'kiln-mouth',
    name: 'Kiln Mouth',
    description:
      'With the kiln calm in you, open both palms like a kiln door and let out what you have been breathing in.',
    discipline: 'ninjutsu',
    element: 'fire',
    needsOpen: { ladder: 'kiln', step: 1 },
    reach: ['close', 'mid'],
    effects: [
      { verb: 'damage', power: 24 },
      { verb: 'afflict', power: 8, harm: 'burn' },
    ],
    chakraCost: 16,
    rank: 'B',
    difficulty: 110,
    // "mouth" in its words is not how it reaches.
    tags: { delivery: ['thrown'] },
  },
];

export const CONTRACTS: readonly ContractDef[] = [
  {
    id: 'kiln-salamanders',
    name: 'The Salamanders of the Old Kilns',
    description:
      'Salamanders who have slept in the kiln coals since the kilns were built, and answer whoever the Kiln Mother allows.',
    summons: [
      {
        id: 'kiln-newt',
        name: 'Kiln Newt',
        description: 'Small, quick and hot underfoot; it spits slag and scampers off.',
        techniqueId: 'summon-kiln-newt',
        standing: 0,
        stats: statLine(0, {
          strength: 5,
          speed: 14,
          stamina: 7,
          reserves: 8,
          chakraControl: 4,
          intellect: 3,
          perception: 10,
          willpower: 5,
          taijutsu: 6,
          ninjutsu: 9,
        }),
        healthScale: 0.5,
        maxChakra: 60,
        traits: ['swift'],
        techniqueIds: ['ember-spit'],
        upkeep: 3,
      },
      {
        id: 'ember-salamander',
        name: 'Ember Salamander',
        description: 'As big as an ox and as stubborn; it wants blood before it will come.',
        techniqueId: 'summon-ember-salamander',
        standing: 2,
        stats: statLine(0, {
          strength: 30,
          speed: 9,
          stamina: 24,
          reserves: 14,
          chakraControl: 6,
          intellect: 4,
          perception: 8,
          willpower: 12,
          taijutsu: 15,
          ninjutsu: 13,
        }),
        healthScale: 1.6,
        maxChakra: 115,
        traits: ['brawler'],
        techniqueIds: ['ember-spit', 'coal-crush'],
        upkeep: 7,
        price: { blood: 8 },
      },
      {
        id: 'kiln-mother',
        name: 'The Kiln Mother',
        description:
          'The oldest of them, as long as a kiln and as hot. She comes for an offering of roasted chestnuts, and leaves if there is none.',
        techniqueId: 'summon-kiln-mother',
        standing: 4,
        stats: statLine(14, {
          strength: 40,
          speed: 7,
          stamina: 34,
          reserves: 36,
          willpower: 28,
          taijutsu: 20,
          ninjutsu: 26,
          genjutsu: 0,
          kenjutsu: 0,
          fuuinjutsu: 0,
        }),
        healthScale: 4,
        maxChakra: 370,
        traits: ['armoured'],
        techniqueIds: ['kiln-breath', 'coal-crush'],
        upkeep: 14,
        price: { offeringId: 'chestnuts' },
      },
    ],
    tastes: ['chestnuts', 'spices'],
    parting:
      'The coals go dark in every kiln at once. Somewhere under the falls the Kiln Mother turns over, and forgets your name.',
  },
  {
    id: 'undercroft-rats',
    name: 'The Rats of the Undercroft',
    description:
      'A cellar contract passed from hand to hand among bandits, worth what a rat is worth.',
    summons: [
      {
        id: 'undercroft-rat',
        name: 'Undercroft Rat',
        description: 'A mangy rat the size of a dog; it fights for whoever paid it last.',
        techniqueId: 'summon-undercroft-rat',
        standing: 0,
        stats: statLine(0, {
          strength: 5,
          speed: 13,
          stamina: 8,
          reserves: 4,
          chakraControl: 2,
          intellect: 3,
          perception: 12,
          willpower: 4,
          taijutsu: 7,
        }),
        healthScale: 0.5,
        maxChakra: 50,
        traits: ['swift'],
        techniqueIds: ['rat-bite'],
        upkeep: 3,
      },
    ],
  },
];
