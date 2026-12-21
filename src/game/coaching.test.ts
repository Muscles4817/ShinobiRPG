import { evenAptitude, STAT_READING, STAT_TIERS } from '@/systems/stats';
import { ctx, newGame, withAllStats } from '@/test/gameFixtures';

import { lessonAway } from './actions/trainWith';
import { requirePerson } from './people/cast';
import { characterModifiers } from './profile';
import {
  ASSIGNMENT_DONE_REGARD,
  ASSIGNMENT_MISSED_REGARD,
  ASSIGNMENT_STEP,
  coachAfterLesson,
} from './sensei/coaching';
import { LAYER_STATS, weakestLayer } from './sensei/lens';
import { ASSIGNMENT_GROWTH } from './sensei/state';
import type { GameState } from './state';
import { senseiWeekView } from './views/senseiWeek';

/** Your sensei's word after each lesson: the verdict, a gift seen, the read, the next work. */

function under(senseiId: string, state: GameState = newGame()): GameState {
  const team = { ...state.people.team!, senseiId };
  return { ...state, people: { ...state.people, team } };
}

function coach(state: GameState): GameState {
  const sensei = requirePerson(state, ctx, state.people.team!.senseiId!);
  return coachAfterLesson(state, ctx, sensei);
}

/** Work in speed, done or far from it. */
const SPEED_DONE = { stat: 'speed' as const, from: 0, target: 0 };
const SPEED_SHORT = { stat: 'speed' as const, from: 0, target: 999 };

function withStat(state: GameState, stat: keyof GameState['character']['stats'], value: number) {
  const stats = { ...state.character.stats, [stat]: value };
  return { ...state, character: { ...state.character, stats } };
}

/** At chūnin level in everything, taijutsu best: nothing missing, so a sensei's lens decides. */
function ready(state: GameState = newGame()): GameState {
  return withStat(withAllStats(state, 15), 'taijutsu', 20);
}

describe('the assignment your sensei sets', () => {
  it('is set at the lesson, by their lens, a step up from where the stat stands', () => {
    const goran = coach(under('goran', ready()));
    const work = goran.character.assignment!;
    expect(work.stat).toBe('taijutsu');
    expect(work.target).toBeGreaterThan(work.from);
    // Tetsu reads what will get you killed: once you are ready by his standard, the work is in
    // your thinnest layer of defence.
    const tetsu = coach(under('tetsu', ready())).character.assignment!;
    expect(LAYER_STATS[weakestLayer(ready().character.stats)]).toContain(tetsu.stat);
    expect(ASSIGNMENT_STEP.E).toBeGreaterThan(ASSIGNMENT_STEP.C);
  });

  it('from a specialist, steers a genin whose art is there to what their kind still lacks', () => {
    // Chūnin-level taijutsu, but too slow and blind to get in close: Gōran works on a way in
    // (here the ninjutsu, the nearer of the two).
    const slow = withStat(
      withStat(withStat(newGame(), 'taijutsu', 15), 'speed', 3),
      'perception',
      3,
    );
    expect(coach(under('goran', slow)).character.assignment?.stat).toBe('ninjutsu');
    // Quick and sharp-eyed, but their taijutsu short of chūnin level: the art is the work.
    const unskilled = withStat(
      withStat(withStat(newGame(), 'taijutsu', 11), 'speed', 15),
      'perception',
      15,
    );
    expect(coach(under('goran', unskilled)).character.assignment?.stat).toBe('taijutsu');
    // Tetsu holds a rounded standard: one art at C, and too few at D. The work is a skill
    // still short of D, the breadth he wants.
    const tetsu = coach(under('tetsu', slow)).character.assignment!;
    expect(STAT_READING[tetsu.stat]).toBe('skill');
    expect(slow.character.stats[tetsu.stat]).toBeLessThan(STAT_TIERS[1]!.min);
  });

  it('comes with the lesson itself, and says so in their word', () => {
    const state = under('goran', ready());
    const taught = lessonAway(state, ctx, requirePerson(state, ctx, 'goran'))!;
    expect(taught.character.assignment).not.toBeNull();
    const word = taught.journal.entries.find((e) => e.heading === 'Gōran’s word');
    expect(word?.chips).toContainEqual({ label: 'Assignment: Taijutsu', tone: 'info' });
    expect(senseiWeekView(taught, ctx)?.assignment).toEqual({
      stat: 'Taijutsu',
      progress: 'barely started',
    });
  });

  it('done, earns regard and a reward of their kind; not done, costs regard', () => {
    const set = coach(under('goran'));
    const work = set.character.assignment!;
    const done = coach(withStat(set, work.stat, work.target));
    expect(done.mentor.regard).toBe(set.mentor.regard + ASSIGNMENT_DONE_REGARD);
    expect(done.journal.entries.at(-1)?.chips).toContainEqual({
      label: 'Assignment done',
      tone: 'gain',
    });
    const missed = coach(set);
    expect(missed.mentor.regard).toBe(set.mentor.regard - ASSIGNMENT_MISSED_REGARD);
  });

  it('a gift-giving sensei hands over a piece for their art', () => {
    const set = coach(under('tetsu'));
    const work = set.character.assignment!;
    const done = coach(withStat(set, work.stat, work.target));
    const gifts = done.inventory;
    expect(gifts).not.toEqual(set.inventory);
  });

  it('pushes growth on the work, but not on your best art', () => {
    const set = coach(under('tetsu', ready()));
    const work = set.character.assignment!;
    expect(work.stat).not.toBe('taijutsu');
    expect(characterModifiers(set.character, ctx).growth[work.stat]).toBeCloseTo(
      characterModifiers(newGame().character, ctx).growth[work.stat] * ASSIGNMENT_GROWTH,
    );
    const goran = coach(under('goran'));
    expect(characterModifiers(goran.character, ctx).growth.taijutsu).toBeCloseTo(
      characterModifiers(newGame().character, ctx).growth.taijutsu,
    );
  });
});

/** How often the last word names a stat: each fact is said once. */
function timesSaid(state: GameState, stat: string): number {
  return (state.journal.entries.at(-1)?.text.toLowerCase().split(stat).length ?? 1) - 1;
}

describe('your sensei’s word, as one speech', () => {
  it('names the work, the edge and the next work once each, with one attribution', () => {
    const set = coach(under('goran'));
    const working = (assignment: typeof SPEED_DONE) => ({
      ...set,
      character: { ...set.character, assignment },
    });
    for (const judged of [coach(working(SPEED_DONE)), coach(working(SPEED_SHORT))]) {
      expect(timesSaid(judged, 'speed')).toBe(1);
      expect(timesSaid(judged, 'taijutsu')).toBe(1);
      expect(judged.journal.entries.at(-1)?.text.match(/ says\b/g)).toHaveLength(1);
    }
  });

  it('says the art once when the work judged and the next are the same', () => {
    const set = coach(under('goran', ready()));
    expect(set.character.assignment?.stat).toBe('taijutsu');
    expect(timesSaid(coach(set), 'taijutsu')).toBe(1);
  });

  it('keeps the numbers in the chips', () => {
    const set = coach(under('goran'));
    expect(coach(set).journal.entries.at(-1)?.text).not.toMatch(/\d/);
  });
});

describe('your sensei’s read', () => {
  it('a sensei who looks for hidden talent names one you haven’t found', () => {
    const start = under('akari', ready());
    const aptitude = { ...evenAptitude(1), fuuinjutsu: 1.6 };
    const unknown = { ...start.character.aptitudeKnown, fuuinjutsu: 'unknown' as const };
    const gifted = {
      ...start,
      character: { ...start.character, aptitude, aptitudeKnown: unknown },
    };
    const seen = coach(gifted);
    expect(seen.character.aptitudeKnown.fuuinjutsu).toBe('sense');
    expect(seen.character.assignment?.stat).toBe('fuuinjutsu');
    expect(timesSaid(seen, 'fūinjutsu')).toBe(1);
  });

  it('brings up the job that beat you, once', () => {
    const beaten = {
      ...under('goran'),
      mentor: { ...under('goran').mentor, lastBeaten: 'Archers: close in.' },
    };
    const told = coach(beaten);
    expect(told.journal.entries.at(-1)?.text).toMatch(
      /brings up the job you went down on\. Archers: close in\./,
    );
    expect(told.mentor.lastBeaten).toBeNull();
  });

  it('ends with the genin years', () => {
    const state = newGame();
    const chunin = { ...state, standing: { ...state.standing, rank: 'chunin' as const } };
    expect(coach(chunin)).toBe(chunin);
  });
});
