import type { TechniqueDef } from '@/systems/techniques';

/**
 * Elemental ninjutsu beyond the first ladder, so each element has more than one way to fight at
 * each grade: fire in flurries and walls, water that whips and drowns, earth that breaks guards
 * and shakes the ground (wind and lightning in `windLightningVariants.ts`). The heaviest need
 * the nature itself.
 */
export const ELEMENT_VARIANTS: readonly TechniqueDef[] = [
  {
    id: 'moth-embers',
    name: 'Moth Embers',
    description:
      'A handful of sparks that flutter out like moths at a paper lantern and burn wherever they settle.',
    discipline: 'ninjutsu',
    element: 'fire',
    spread: 'single',
    effects: [
      { verb: 'damage', power: 14, hits: 3 },
      { verb: 'afflict', power: 4, harm: 'burn' },
    ],
    chakraCost: 9,
    rank: 'D',
    difficulty: 60,
    tags: { delivery: ['thrown'] },
  },
  {
    id: 'hearth-wall',
    name: 'Hearth Wall',
    description:
      'A sheet of flame thrown up from the ground between you and the blow, hot enough to turn most things aside.',
    discipline: 'ninjutsu',
    element: 'fire',
    spread: 'single',
    wall: 'small',
    effects: [{ verb: 'substitute', power: 11 }],
    chakraCost: 10,
    rank: 'C',
    difficulty: 80,
  },
  {
    id: 'kiln-serpent',
    name: 'Kiln Serpent',
    description:
      'A long rope of fire that winds out across the field and wraps its target in heat the way a kiln wraps a pot.',
    discipline: 'ninjutsu',
    element: 'fire',
    reach: ['mid', 'far'],
    spread: 'single',
    effects: [
      { verb: 'damage', power: 24 },
      { verb: 'afflict', power: 8, harm: 'burn' },
    ],
    chakraCost: 18,
    rank: 'B',
    needs: { nature: 'fire' },
    difficulty: 115,
    tags: { delivery: ['threads'] },
  },
  {
    id: 'festival-pyre',
    name: 'Festival Pyre',
    description:
      'The bonfire that closes the lantern festival, lit in one breath across the whole field, and too bright to look into.',
    discipline: 'ninjutsu',
    element: 'fire',
    spread: 'area',
    effects: [
      { verb: 'area', power: 20, size: 'wide' },
      { verb: 'daze', power: 8 },
    ],
    chakraCost: 30,
    rank: 'A',
    needs: { nature: 'fire', control: 'C' },
    difficulty: 140,
    tags: { delivery: ['from-ground'] },
  },
  {
    id: 'canal-whip',
    name: 'Canal Whip',
    description:
      'A rope of canal water cracked out at arm’s length that snaps round a leg and drags its owner in.',
    discipline: 'ninjutsu',
    element: 'water',
    reach: ['close', 'mid'],
    spread: 'single',
    effects: [
      { verb: 'damage', power: 10 },
      { verb: 'knock', power: 6, to: 'close' },
    ],
    chakraCost: 8,
    rank: 'D',
    difficulty: 55,
    tags: { delivery: ['threads'] },
  },
  {
    id: 'rain-needles',
    name: 'Rain Needles',
    description:
      'A short squall of water needles thrown from far off, each one stinging alone like the first drops of a storm.',
    discipline: 'ninjutsu',
    element: 'water',
    reach: ['mid', 'far'],
    spread: 'single',
    effects: [{ verb: 'damage', power: 16, hits: 4 }],
    chakraCost: 12,
    rank: 'C',
    needs: { control: 'D' },
    difficulty: 85,
    tags: { delivery: ['thrown'] },
  },
  {
    id: 'millrace-prison',
    name: 'Millrace Prison',
    description:
      'Water closes round them like the race under a mill wheel, holding them in its pull and drowning the chakra out of their hands.',
    discipline: 'ninjutsu',
    element: 'water',
    spread: 'single',
    effects: [
      { verb: 'pin', power: 16 },
      { verb: 'seal', power: 6 },
    ],
    chakraCost: 18,
    rank: 'B',
    needs: { nature: 'water', control: 'C' },
    difficulty: 115,
    tags: { delivery: ['from-ground'] },
  },
  {
    id: 'floodgate-surge',
    name: 'Floodgate Surge',
    description:
      'Open every gate of the river at once and let the flood carry the fight down the valley.',
    discipline: 'ninjutsu',
    element: 'water',
    spread: 'area',
    effects: [
      { verb: 'area', power: 20, size: 'wide' },
      { verb: 'knock', power: 10, to: 'far' },
    ],
    chakraCost: 30,
    rank: 'A',
    needs: { nature: 'water' },
    difficulty: 140,
    tags: { delivery: ['burst'] },
  },
  {
    id: 'stone-knuckle',
    name: 'Stone Knuckle',
    description:
      'Earth packed round the fist as hard as a mason’s mallet, thrown straight through whatever guard is up.',
    discipline: 'ninjutsu',
    element: 'earth',
    reach: ['close'],
    spread: 'single',
    effects: [{ verb: 'break', power: 14 }],
    chakraCost: 9,
    rank: 'D',
    difficulty: 60,
    tags: { delivery: ['strike'] },
  },
  {
    id: 'quarry-spikes',
    name: 'Quarry Spikes',
    description:
      'Stakes of raw stone burst up under them, crude and badly aimed but heavy enough to break bone where they catch.',
    discipline: 'ninjutsu',
    element: 'earth',
    reach: ['close', 'mid'],
    accuracy: 'wild',
    spread: 'single',
    effects: [{ verb: 'damage', power: 21 }],
    chakraCost: 12,
    rank: 'C',
    difficulty: 85,
    tags: { delivery: ['from-ground'] },
  },
  {
    id: 'kiln-quake',
    name: 'Kiln Quake',
    description:
      'Stamp once and the ground heaves the way the old kiln hill did the year it fell, throwing everyone off their feet.',
    discipline: 'ninjutsu',
    element: 'earth',
    spread: 'area',
    effects: [
      { verb: 'area', power: 18, size: 'wide' },
      { verb: 'daze', power: 10 },
    ],
    chakraCost: 30,
    rank: 'A',
    needs: { nature: 'earth' },
    difficulty: 140,
    tags: { delivery: ['from-ground'] },
  },
];
