// @vitest-environment jsdom
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import { fightNames, type CombatView, type ScoutingRead } from '@/game';

import { FightScene, FightStage } from './FightScene';

const body = { health: 100, maxHealth: 100, chakra: 50, maxChakra: 50, statuses: [] };
const view: CombatView = {
  round: 1,
  combatants: [
    { id: 'aoi', name: 'Aoi', side: 'player', ...body },
    { id: 'rin', name: 'Rin', side: 'player', ...body },
    { id: 'goro', name: 'Goro', side: 'enemy', ...body },
  ],
  story: [],
  options: [],
  range: 'close',
  spacing: {
    pairs: [
      { a: 'aoi', b: 'goro', band: 'close' },
      { a: 'rin', b: 'goro', band: 'far' },
    ],
    groups: [['aoi', 'goro'], ['rin']],
  },
};

function renderScene(onSelect: (id: string) => void = () => undefined) {
  render(
    <FightScene
      view={view}
      backdrop="leaf-village"
      slot="evening"
      reads={{ goro: { pace: 'faster' } as ScoutingRead }}
      selected={null}
      onSelect={onSelect}
    />,
  );
}

describe('the fight scene', () => {
  it('locks a group in a ring, and stamps each foe with its distance from you', () => {
    renderScene();
    expect(screen.getByText('Locked')).toBeTruthy();
    expect(screen.getByText(/Distances from/).textContent).toBe('Distances from you');
    expect(screen.getByRole('button', { name: /^Goro/ }).textContent).toContain('Close');
  });

  it('marks a foe likely to act before you', () => {
    renderScene();
    expect(screen.getByRole('button', { name: /^Goro/ }).textContent).toContain('Faster');
  });

  it('measures from a teammate once you tap them, and reads whoever you tap', async () => {
    const picked: string[] = [];
    renderScene((id) => picked.push(id));
    await userEvent.click(screen.getByRole('button', { name: /^Rin/ }));
    expect(screen.getByText(/Distances from/).textContent).toBe('Distances from Rin');
    expect(screen.getByRole('button', { name: /^Goro/ }).textContent).toContain('Far');
    await userEvent.click(screen.getByRole('button', { name: /^Goro/ }));
    expect(picked).toEqual(['rin', 'goro']);
  });

  it('as the watch stage, lights whoever acts, marks whom they act on, and stamps no distances', () => {
    render(
      <FightStage
        view={view}
        backdrop="leaf-village"
        slot="evening"
        names={fightNames(view)}
        actorId="aoi"
        targetId="goro"
        range="mid"
        banner="Coming at you"
      />,
    );
    expect(screen.getByRole('img', { name: /^Aoi/ }).className).toContain('acting');
    expect(screen.getByRole('img', { name: /^Goro/ }).className).toContain('struck');
    expect(screen.queryByText('Close')).toBeNull();
    expect(screen.getByText('mid').closest('p')?.textContent).toBe('Fighting at mid range');
    expect(screen.getByText('Coming at you')).toBeInTheDocument();
    expect(screen.queryByRole('button')).toBeNull();
  });
});
