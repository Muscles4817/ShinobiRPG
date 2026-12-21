import type { CombatEvent } from '@/systems/combat';
import { divider, orderedDivider, said } from '@/test/story';

import { foldOrder, NO_ORDER, turnsOf } from './actingOrder';

const line = (actor: string) => said('A line.', actor);

const turnsAfter = (events: readonly CombatEvent[]) => turnsOf(events.reduce(foldOrder, NO_ORDER));

describe('the acting order on the watch screen', () => {
  it('names everyone in the exchange from its divider, before anyone acts', () => {
    expect(turnsAfter([orderedDivider(['a', 'b', 'c'])])).toEqual([
      { id: 'a', state: 'waiting' },
      { id: 'b', state: 'waiting' },
      { id: 'c', state: 'waiting' },
    ]);
  });

  it('keeps someone who falls before their turn, marked fallen only once they fall', () => {
    const opening = [orderedDivider(['a', 'b', 'c']), line('a')];
    expect(turnsAfter(opening).map((t) => t.state)).toEqual(['now', 'waiting', 'waiting']);
    const fell = turnsAfter([...opening, { kind: 'fall', who: 'c' }, line('b')]);
    expect(fell.map((t) => t.state)).toEqual(['done', 'now', 'fallen']);
  });

  it('starts afresh at the next divider', () => {
    const next = turnsAfter([
      orderedDivider(['a', 'b']),
      line('a'),
      line('b'),
      orderedDivider(['b', 'a']),
    ]);
    expect(next).toEqual([
      { id: 'b', state: 'waiting' },
      { id: 'a', state: 'waiting' },
    ]);
  });

  it('with no order told, lists only those who have acted so far', () => {
    expect(turnsAfter([divider()])).toEqual([]);
    expect(turnsAfter([divider(), line('b')])).toEqual([{ id: 'b', state: 'now' }]);
  });

  it('adds someone who came on mid-exchange when they act', () => {
    const turns = turnsAfter([orderedDivider(['a']), line('a'), line('clone-1')]);
    expect(turns.map((t) => t.id)).toEqual(['a', 'clone-1']);
  });
});
