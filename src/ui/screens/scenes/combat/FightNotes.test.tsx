// @vitest-environment jsdom
import { render, screen, within } from '@testing-library/react';

import type { CombatView } from '@/game';

import { IfHit, PlanHead } from './FightNotes';

const body = { health: 100, maxHealth: 100, chakra: 50, maxChakra: 50, statuses: [] };
const defence = (group: string, label: string) => ({
  id: `${group}:${label}`,
  label,
  detail: '',
  kind: 'plan' as const,
  group,
  setting: 'Defence',
  selected: true,
});
const view: CombatView = {
  round: 3,
  combatants: [
    { id: 'aoi', name: 'Aoi', side: 'player', ...body },
    { id: 'goro', name: 'Goro', side: 'enemy', ...body },
  ],
  story: [],
  options: [defence('Close', 'Guard'), defence('Mid', 'Dodge')],
  range: 'mid',
};

describe('the plan screen’s notes', () => {
  it('heads the round with where it is and the odds', () => {
    render(
      <PlanHead
        view={view}
        place={{ where: 'the pass', backdrop: 'leaf-village', slot: 'morning' }}
      />,
    );
    expect(screen.getByRole('heading', { name: 'Round three' })).toBeTruthy();
    expect(screen.getByText('the pass in the morning, one on one')).toBeTruthy();
  });

  it('stamps the defence ready where you stand', () => {
    render(<IfHit view={view} />);
    const ready = within(screen.getByRole('region', { name: 'If you are hit' })).getAllByRole(
      'listitem',
    );
    expect(ready.map((r) => r.textContent)).toEqual([
      'Up closeGuard',
      'At mid rangeDodgeReady',
      'Far offNothing',
    ]);
  });
});
