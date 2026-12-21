// @vitest-environment jsdom
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import type { ReadyDefence } from '@/game';

import { Incoming } from './Incoming';

/** The stop when something comes at you: the defence ready where it came from, and Carry on. */

const ready: ReadyDefence[] = [
  { band: 'close', where: 'Up close', defence: 'Guard', held: true, here: true },
  { band: 'mid', where: 'At mid range', defence: 'Dodge', held: true, here: false },
  { band: 'far', where: 'Far off', defence: 'Nothing', held: false, here: false },
];

describe('the stop when something comes at you', () => {
  it('names the defence kept ready at the beat’s distance, and carries on', async () => {
    const carried: string[] = [];
    render(
      <Incoming
        ready={ready}
        range="mid"
        onCarryOn={() => {
          carried.push('on');
        }}
      />,
    );
    expect(screen.getByText('Dodge')).toBeInTheDocument();
    expect(screen.getByText('At mid range')).toBeInTheDocument();
    expect(screen.getByText('Ready')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Carry on' }));
    expect(carried).toEqual(['on']);
  });

  it('offers only Carry on when no defence was set for the round, as when watching', () => {
    render(<Incoming ready={[]} range="close" onCarryOn={() => undefined} />);
    expect(screen.queryByText('Kept ready there')).toBeNull();
    expect(screen.getByRole('button', { name: 'Carry on' })).toBeInTheDocument();
  });
});
