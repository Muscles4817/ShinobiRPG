import type { TechniqueDef } from '@/systems/techniques';

/**
 * Combination techniques: each half plays only beside a teammate who knows the other. A
 * teammate knows the half in their specialty.
 */
export const COMBO_TECHNIQUES: readonly TechniqueDef[] = [
  {
    id: 'gale-palm',
    name: 'Wind Release: Gale Palm',
    description: 'A clap that turns into a gale, carrying a partner’s thrown steel twice as fast.',
    discipline: 'ninjutsu',
    element: 'wind',
    spread: 'single',
    effects: [
      { verb: 'damage', power: 10 },
      { verb: 'knock', power: 6, to: 'mid' },
    ],
    chakraCost: 8,
    rank: 'D',
    difficulty: 55,
    combo: { partnerTechniqueId: 'twin-rising-dragons' },
    tags: { delivery: ['thrown'] },
  },
  {
    id: 'twin-rising-dragons',
    name: 'Rising Twin Dragons',
    description: 'Two scrolls unroll into a storm of blades that rides whatever wind it is given.',
    discipline: 'kenjutsu',
    moulded: true,
    needs: { weapon: 'blade' },
    // Thrown steel from the scrolls: it flies at mid and far, as thrown blades do.
    reach: ['mid', 'far'],
    spread: 'single',
    effects: [{ verb: 'damage', power: 18, hits: 3 }],
    chakraCost: 9,
    rank: 'D',
    difficulty: 55,
    combo: { partnerTechniqueId: 'gale-palm' },
  },
];
