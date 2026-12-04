import type { CombatEvent } from '../../storyContract';
import type { PlanFighter, PlanState } from './state';
import { DAZED } from './statusNames';
import { trimmedStory } from './cast';
import { fightSummary } from './summary';

/** A fighter as the summary reads one: who, which side, and whether still up at the end. */
function body(id: string, side: 'player' | 'enemy', down = false) {
  const you = id === 'player';
  return {
    id,
    name: id,
    called: you ? 'you' : `the ${id}`,
    grammar: you ? 'you' : 'it',
    side,
    isPlayer: you,
    health: down ? 0 : 50,
    maxHealth: 100,
  } as unknown as PlanFighter;
}

/** A fight's story written as it is told: exchanges opening, hits, dazes and falls. */
function story() {
  const events: CombatEvent[] = [];
  const health: Record<string, number> = {};
  const script = {
    events,
    /** An exchange opens: everyone stands; the first of a round opens it. */
    exchange(ids: readonly string[], opensRound = false) {
      for (const who of ids) {
        health[who] ??= 100;
        events.push({ kind: 'stand', who, pools: { health: health[who] }, statuses: [] });
      }
      events.push({
        kind: 'told',
        text: '— exchange —',
        divider: true,
        ...(opensRound ? { opensRound: true } : {}),
      });
      return script;
    },
    hit(by: string, on: string, harm: number, smashed = false) {
      health[on] = Math.max(0, (health[on] ?? 100) - harm);
      events.push({ kind: 'health', who: on, to: health[on], cause: 'hit', by });
      if (health[on] <= 0) events.push({ kind: 'fall', who: on });
      const reactions = smashed ? [{ reaction: 'guard-broken' as const, by: on, on: by }] : [];
      events.push({
        kind: 'told',
        text: 'A hit.',
        actor: by,
        amounts: [{ kind: 'harm', amount: harm }],
        reactions,
      });
      return script;
    },
    daze(by: string, on: string) {
      events.push({ kind: 'told', text: 'A daze.', actor: by });
      events.push({ kind: 'status', who: on, statuses: [DAZED] });
      return script;
    },
  };
  return script;
}

const stateOf = (fighters: readonly PlanFighter[], bout: number, events: readonly CombatEvent[]) =>
  ({ fighters, bout, story: events }) as unknown as PlanState;

const PAIR = ['player', 'wolf'];

describe('the fight summed up from its story', () => {
  it('names a daze that came just before the last foe went down', () => {
    const s = story().exchange(PAIR, true).exchange(PAIR).exchange(PAIR).exchange(PAIR);
    s.exchange(PAIR, true).daze('player', 'wolf').exchange(PAIR).hit('player', 'wolf', 100);
    const fighters = [body('player', 'player'), body('wolf', 'enemy', true)];
    expect(fightSummary(stateOf(fighters, 2, s.events), 'victory')).toBe(
      'You won in two rounds. You dazed the wolf in the second round, and it never found its feet again.',
    );
  });

  it('keeps to who went down when nothing turned it', () => {
    const s = story().exchange(PAIR, true).hit('player', 'wolf', 100);
    const fighters = [body('player', 'player'), body('wolf', 'enemy', true)];
    expect(fightSummary(stateOf(fighters, 1, s.events), 'victory')).toBe(
      'You won in a single round. The wolf went down in the first round.',
    );
  });

  it('counts a lost bout fought to the last only until you went down', () => {
    const ids = ['player', 'dog', 'bear'];
    const s = story().exchange(ids, true).hit('bear', 'player', 100);
    s.exchange(['dog', 'bear'], true).hit('bear', 'dog', 100);
    const fighters = [
      body('player', 'player', true),
      body('dog', 'player', true),
      body('bear', 'enemy'),
    ];
    expect(fightSummary(stateOf(fighters, 2, s.events), 'defeat')).toMatch(
      /^You lasted a single round before going down\./,
    );
  });

  it('keeps the biggest smashed guard, not the last one', () => {
    const ids = ['player', 'bear'];
    const s = story().exchange(ids, true).exchange(ids).exchange(ids).exchange(ids);
    s.hit('bear', 'player', 58, true);
    s.exchange(ids, true).hit('bear', 'player', 37).hit('bear', 'player', 5, true);
    const fighters = [body('player', 'player', true), body('bear', 'enemy')];
    expect(fightSummary(stateOf(fighters, 2, s.events), 'defeat')).toBe(
      'You lasted two rounds before going down. The bear smashed through your guard in the first round, and it was over soon after.',
    );
  });

  it('never makes the killing blow its own turning point', () => {
    const s = story().exchange(PAIR, true).hit('player', 'wolf', 100, true);
    const fighters = [body('player', 'player'), body('wolf', 'enemy', true)];
    expect(fightSummary(stateOf(fighters, 1, s.events), 'victory')).toBe(
      'You won in a single round. The wolf went down in the first round.',
    );
  });

  it('reads the turn of a lost fight from an ally’s fall', () => {
    const ids = ['player', 'dog', 'bear'];
    const s = story().exchange(ids, true).hit('bear', 'dog', 100);
    s.exchange(ids, true)
      .exchange(ids, true)
      .hit('bear', 'player', 20)
      .exchange(ids)
      .hit('bear', 'player', 80);
    const fighters = [
      body('player', 'player', true),
      body('dog', 'player', true),
      body('bear', 'enemy'),
    ];
    expect(fightSummary(stateOf(fighters, 3, s.events), 'defeat')).toBe(
      'You lasted three rounds before going down. Once the dog went down in the first round, it turned against you.',
    );
  });

  it('says how long a stalemate and an escape went, and no turning point', () => {
    const s = story().exchange(PAIR, true).hit('wolf', 'player', 40).exchange(PAIR, true);
    const fighters = [body('player', 'player'), body('wolf', 'enemy')];
    expect(fightSummary(stateOf(fighters, 2, s.events), 'stalemate')).toBe(
      'You fought two rounds to a standstill. The wolf was still standing.',
    );
    expect(fightSummary(stateOf(fighters, 2, s.events), 'escaped')).toBe(
      'You got away after two rounds. The wolf was still standing.',
    );
  });

  it('names the one hit again where two would both be "he"', () => {
    const man = (id: string, side: 'player' | 'enemy', down = false) =>
      ({
        ...body(id, side, down),
        called: undefined,
        name: id,
        grammar: 'he',
      }) as unknown as PlanFighter;
    const ids = ['player', 'Goran', 'Thug'];
    const s = story().exchange(ids, true).hit('Goran', 'Thug', 60).hit('player', 'Thug', 40);
    const fighters = [body('player', 'player'), man('Goran', 'player'), man('Thug', 'enemy', true)];
    expect(fightSummary(stateOf(fighters, 1, s.events), 'victory')).toBe(
      'You won in a single round. Goran hit Thug hard in the first round, and Thug never came back from it.',
    );
  });

  it('sums up a fight whose story was trimmed as it would the whole of it', () => {
    const ids = ['player', 'wolf'];
    const s = story();
    for (let round = 0; round < 12; round += 1) {
      s.exchange(ids, true).hit('wolf', 'player', 1).exchange(ids).hit('player', 'wolf', 1);
      s.exchange(ids).exchange(ids);
    }
    s.exchange(ids, true).hit('player', 'wolf', 60, true).exchange(ids).hit('player', 'wolf', 50);
    const fighters = [body('player', 'player'), body('wolf', 'enemy', true)];
    const whole = stateOf(fighters, 13, s.events);
    const trimmed = trimmedStory(whole);
    expect(trimmed.storyDropped).toBeGreaterThan(0);
    expect(fightSummary(trimmed, 'victory')).toBe(fightSummary(whole, 'victory'));
    expect(fightSummary(whole, 'victory')).toMatch(/smashed through the wolf’s guard/);
    // What it keeps of the trimmed part is only what could still swing the end.
    expect(trimmed.chronicle?.swings.length).toBeLessThan(8);
  });

  it('says no round words for a save trimmed before the chronicle was kept', () => {
    const s = story().exchange(PAIR, true).hit('wolf', 'player', 100);
    const fighters = [body('player', 'player', true), body('wolf', 'enemy')];
    const old = { ...stateOf(fighters, 7, s.events), storyDropped: 40 } as PlanState;
    expect(fightSummary(old, 'defeat')).toBe(
      'You lasted seven rounds before going down. The wolf was still standing.',
    );
  });
});
