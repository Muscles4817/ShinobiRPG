import { newGame } from '@/test/gameFixtures';

import { deserialize } from './save';

describe('the held-back migration', () => {
  it('gives a save from before no exam its team was held back from', () => {
    const game = newGame();
    const { heldBack: _held, ...exams } = game.exams;
    const loaded = deserialize(JSON.stringify({ version: 76, state: { ...game, exams } }));
    if (!loaded.ok) throw new Error(loaded.error);
    expect(loaded.value.exams.heldBack).toBe(0);
  });
});
