import { createStats, evenAptitude, type StatId } from '@/systems/stats';

import { lensPick, type Trainee } from './lens';

/** A genin with these stats over an even line, ordinary talent, nothing hopeless. */
function trainee(
  marks: Parameters<typeof createStats>[1],
  gifts: Partial<Record<StatId, number>> = {},
): Trainee {
  return {
    stats: createStats(8, marks),
    aptitude: { ...evenAptitude(1), ...gifts },
    hopeless: (stat) => stat === 'kenjutsu',
  };
}

const SKILLS: StatId[] = ['taijutsu', 'ninjutsu', 'genjutsu', 'kenjutsu', 'chakraControl'];

describe('a sensei’s lens among the skills a gap wants', () => {
  it('each lens looks for its own kind of work', () => {
    const genin = trainee({ taijutsu: 3, ninjutsu: 1, chakraControl: 2 }, { genjutsu: 1.5 });
    // The weakest of them, never one they can't grow.
    expect(lensPick(genin, 'weakest-stat', SKILLS)).toBe('genjutsu');
    // What the team leans on: chakra control is the one skill among those stats.
    expect(lensPick(genin, 'team-gap', SKILLS)).toBe('chakraControl');
    // A talent not yet made anything of.
    expect(lensPick(genin, 'hidden-talent', SKILLS)).toBe('genjutsu');
    // Building on what they have is the nearest, which the shortfall already picks.
    expect(lensPick(genin, 'specialty', SKILLS)).toBeNull();
  });

  it('finds nothing when none of its kind is among them', () => {
    const genin = trainee({ speed: -4, perception: -4 });
    // Evasion is the thinnest layer, and no skill builds it.
    expect(lensPick(genin, 'weakest-defence', SKILLS)).toBeNull();
    expect(lensPick(genin, 'hidden-talent', SKILLS)).toBeNull();
  });

  it('a team gap is the team stat nobody on the team is good at', () => {
    const genin = trainee({ intellect: -3, perception: -2 });
    // A teammate is sharp, so the work falls to the next thing nobody does.
    const team = {
      ...genin,
      teamBest: (stat: StatId) => (stat === 'intellect' ? 15 : genin.stats[stat]),
    };
    expect(lensPick(genin, 'team-gap', ['intellect', 'perception'])).toBe('intellect');
    expect(lensPick(team, 'team-gap', ['intellect', 'perception'])).toBe('perception');
  });
});
