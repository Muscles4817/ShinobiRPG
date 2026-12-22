// @vitest-environment jsdom
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import { combatScene, fightReplay, SEEN_IN_FULL, type CombatView } from '@/game';
import { act, ctx, newGame, withAllStats } from '@/test/gameFixtures';
import { divider, health, orderedDivider, said, stand } from '@/test/story';

import { WatchScreen } from './WatchScreen';

/** The stage keeps to the story: no one on it before the line that brings them. */

function sparView() {
  const sparring = act(withAllStats(newGame(), 7), { type: 'spar', personId: 'kaen' });
  return combatScene(act(sparring, { type: 'combatAct', optionId: 'begin' }), ctx)!;
}

/** The watch screen playing `view`'s story from its start, everyone standing as `base` has them. */
function renderWatch(view: CombatView, base: CombatView) {
  return render(
    <WatchScreen
      view={view}
      beats={fightReplay(view, 0)}
      fresh
      waiting={false}
      place={{ where: 'the village', backdrop: 'leaf-village', slot: 'evening' }}
      onPick={() => undefined}
      onWatched={() => undefined}
      onPlan={null}
      onLeave={null}
      before={{ combatants: base.combatants, spacing: null, ready: [] }}
      sightOf={() => SEEN_IN_FULL}
    />,
  );
}

describe('the watch screen’s stage (smoke test)', () => {
  it('shows a shadow clone only from the line that made it, and the hit only as it lands', async () => {
    const base = sparView();
    const you = base.combatants.find((c) => c.side === 'player')!;
    const clone = { ...you, id: 'clone-1', name: 'Shadow Clone', health: 100 };
    const view = {
      ...base,
      combatants: [...base.combatants, clone],
      story: [
        stand('player', { health: 100 }),
        stand('person:kaen', { health: 100 }),
        divider(),
        said('You step in.', 'player'),
        { kind: 'join' as const, who: 'clone-1', pools: { chakra: 20, health: 100 }, statuses: [] },
        said('You split into shadow clones.', 'player'),
      ],
      storyOffset: 0,
    };
    const user = userEvent.setup();
    renderWatch(view, base);
    const stage = within(screen.getByRole('region', { name: 'The field' }));
    expect(stage.queryByLabelText(/^Shadow Clone/)).toBeNull();
    await user.click(screen.getByRole('button', { name: 'Skip' }));
    expect(stage.getByLabelText(/^Shadow Clone/)).toBeInTheDocument();
  });

  it('shows everyone in the acting order from the first beat, even one who falls before their turn', async () => {
    const base = sparView();
    const view = {
      ...base,
      story: [
        stand('player', { health: 100 }),
        stand('person:kaen', { health: 10 }),
        orderedDivider(['player', 'person:kaen']),
        health('person:kaen', 0, 'player'),
        said('You strike Kaen down.', 'player', { named: ['player', 'person:kaen'] }),
        { kind: 'fall' as const, who: 'person:kaen' },
        said('The fight is over.'),
      ],
      storyOffset: 0,
    };
    const user = userEvent.setup();
    const { container } = renderWatch(view, base);
    const tags = () => [...container.querySelectorAll('.order-tag')].map((t) => t.className);
    expect(tags()).toEqual(['order-tag player waiting', 'order-tag enemy waiting']);
    await user.click(screen.getByRole('button', { name: 'Skip' }));
    expect(tags()).toEqual(['order-tag player done', 'order-tag enemy fallen']);
  });
});
