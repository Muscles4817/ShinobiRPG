import { createStats, STAT_IDS, type Limits, type StatId } from '@/systems/stats';

import type { ReadinessStandard } from '@/content';

import { fighterTypeOf, type ReadinessLine } from './fighterTypes';
import { readinessShortfall } from './readiness';

/** A genin's stats: the academy line, with what they have worked at. */
const genin = (marks: Parameters<typeof createStats>[1]) => createStats(5, marks);
/** What a sensei says is missing. */
const gapOf = (line: ReadinessLine, standard: ReadinessStandard) =>
  readinessShortfall(line, standard)?.text ?? null;
/** The stat a specialist sets work on. */
const focusOf = (line: ReadinessLine, limits?: Limits) =>
  readinessShortfall(line, 'specialist', { limits })?.stat ?? null;
/** Limits that let every stat grow far, except those named. */
const limitedIn = (capped: Partial<Record<StatId, number>>): Limits =>
  Object.fromEntries(STAT_IDS.map((id) => [id, capped[id] ?? 60])) as Record<StatId, number>;

describe('kinds of fighter', () => {
  it('reads the kind a stat line fits best', () => {
    expect(fighterTypeOf(genin({ taijutsu: 10, speed: 9, perception: 8 })).id).toBe('brawler');
    expect(fighterTypeOf(genin({ kenjutsu: 10, speed: 9, perception: 8 })).id).toBe(
      'weapons-fighter',
    );
    // The weapon art with sharp eyes: a thrower who keeps the fight at range.
    expect(fighterTypeOf(genin({ kenjutsu: 10, speed: 10, perception: 12 })).id).toBe('marksman');
    expect(fighterTypeOf(genin({ genjutsu: 10, chakraControl: 8, intellect: 8 })).id).toBe(
      'illusionist',
    );
    expect(fighterTypeOf(genin({ perception: 12, chakraControl: 8, genjutsu: 5 })).id).toBe(
      'sensor',
    );
    expect(fighterTypeOf(genin({ chakraControl: 10, ninjutsu: 9, strength: 9 })).id).toBe(
      'battle-medic',
    );
    expect(fighterTypeOf(genin({ taijutsu: 9, ninjutsu: 9, speed: 9 })).id).toBe('close-caster');
  });

  it('never judges a fighter as a kind whose needs lie past their talent', () => {
    // Sharp eyes and a blade read as a marksman, who needs the speed to keep a fight at range.
    const thrower = genin({ kenjutsu: 5, speed: 5, perception: 7 });
    expect(fighterTypeOf(thrower).id).toBe('marksman');
    // A body that will never be that fast is judged as the kind it can become.
    const slow = limitedIn({ speed: 11 });
    const reach = (stat: StatId) => stat !== 'speed';
    expect(fighterTypeOf(thrower, reach).id).not.toBe('marksman');
    expect(gapOf(thrower, 'specialist')).toMatch(/as a marksman/);
    expect(readinessShortfall(thrower, 'specialist', { limits: slow })?.text).not.toMatch(
      /marksman/,
    );
  });

  it('never judges a fighter as a kind whose partner, hive or summons they lack', () => {
    const plain = genin({ chakraControl: 4, reserves: 4 });
    const kitOnly = (stat: StatId) => stat === 'chakraControl' || stat === 'reserves';
    expect(fighterTypeOf(plain, kitOnly).id).not.toBe('hive-user');
  });

  it('reads all-rounders, tacticians, Gentle Fist strikers, binders and swarmers', () => {
    // Two arts and control, with the legs to choose the distance.
    const rounded = genin({ ninjutsu: 9, genjutsu: 9, chakraControl: 9, perception: 9 });
    expect(fighterTypeOf(rounded).id).toBe('all-rounder');
    // The same two arts with the wits instead of the legs.
    const thinker = genin({ ninjutsu: 9, genjutsu: 9, chakraControl: 9, intellect: 12 });
    expect(fighterTypeOf(thinker).id).toBe('tactician');
    expect(fighterTypeOf(genin({ taijutsu: 9, chakraControl: 9, perception: 9 })).id).toBe(
      'precision-striker',
    );
    expect(fighterTypeOf(genin({ ninjutsu: 9, intellect: 12, chakraControl: 9 })).id).toBe(
      'binder',
    );
    expect(fighterTypeOf(genin({ ninjutsu: 9, reserves: 12, stamina: 12 })).id).toBe('swarmer');
  });
});

describe('a specialist sensei', () => {
  it('wants every need of the kind at chūnin level, the way in as much as the art', () => {
    // C taijutsu, but too slow and blind to get in close, and no ninjutsu to do it instead.
    const slow = genin({ taijutsu: 10, speed: 2, perception: 2 });
    expect(gapOf(slow, 'specialist')).toMatch(/to get in close safely at chūnin level/);
    // The same art with the body to close: ready.
    expect(gapOf(genin({ taijutsu: 10, speed: 9, perception: 9 }), 'specialist')).toBeNull();
    // Or ninjutsu to close with instead of raw speed.
    expect(gapOf(genin({ taijutsu: 10, ninjutsu: 9 }), 'specialist')).toBeNull();
  });

  it('judges a genin by the kind they suit, and steers them to what it lacks', () => {
    const illusionist = genin({ genjutsu: 10, chakraControl: 9, intellect: 3 });
    expect(gapOf(illusionist, 'specialist')).toMatch(/wits.*as an illusionist/);
    expect(focusOf(illusionist)).toBe('intellect');
    // Ready: nothing to steer towards.
    expect(focusOf(genin({ genjutsu: 10, chakraControl: 9, intellect: 9 }))).toBeNull();
    // The art itself is a need like any other: short of it, they are set to work it.
    expect(focusOf(genin({ genjutsu: 6, chakraControl: 9, intellect: 9 }))).toBe('genjutsu');
  });

  it('sets work by a way the genin can grow into', () => {
    // A close fighter short of the way in: speed and eyes, or ninjutsu.
    const slow = genin({ taijutsu: 10, speed: 6, perception: 4, ninjutsu: 3 });
    expect(focusOf(slow)).toBe('perception');
    // Eyes that can never reach chūnin level: they close with ninjutsu instead.
    expect(focusOf(slow, limitedIn({ perception: 6 }))).toBe('ninjutsu');
    // When no way can, they are not judged as a close fighter at all.
    expect(focusOf(slow, limitedIn({ perception: 6, ninjutsu: 4 }))).not.toBe('perception');
    // When no kind can be reached, the nearest is still worked, as far as it will go.
    expect(focusOf(slow, limitedIn(Object.fromEntries(STAT_IDS.map((id) => [id, 6]))))).toBe(
      'perception',
    );
  });

  it('never counts a sharp mind or a fast body alone', () => {
    expect(gapOf(genin({ intellect: 30, speed: 25, strength: 20 }), 'specialist')).not.toBeNull();
  });
});

describe('a rounded sensei', () => {
  it('wants a skill at chūnin level and breadth across the rest', () => {
    expect(gapOf(createStats(12), 'rounded')).toMatch(/chūnin level/);
    expect(gapOf(genin({ taijutsu: 9 }), 'rounded')).toMatch(/4 skills at D/);
    const broad = genin({ taijutsu: 9, ninjutsu: 4, chakraControl: 4, kenjutsu: 4 });
    expect(gapOf(broad, 'rounded')).toBeNull();
  });

  it('sets work on the skill nearest what is missing', () => {
    // No skill at C yet: the best of them is worked up.
    expect(readinessShortfall(genin({ ninjutsu: 7 }), 'rounded')?.stat).toBe('ninjutsu');
    // A skill at C, too few at D: the next nearest D.
    const narrow = genin({ taijutsu: 9, kenjutsu: 2 });
    expect(readinessShortfall(narrow, 'rounded')?.stat).toBe('kenjutsu');
  });

  it('lets the sensei’s lens choose among the skills that would close the gap', () => {
    // No skill at C: the candidates are the skills already at D, nearest the mark.
    const two = genin({ ninjutsu: 7, genjutsu: 4 });
    const offered: StatId[][] = [];
    const choose = (candidates: readonly StatId[]) => {
      offered.push([...candidates]);
      return candidates.includes('genjutsu') ? 'genjutsu' : null;
    };
    expect(readinessShortfall(two, 'rounded', { choose })?.stat).toBe('genjutsu');
    expect(offered[0]?.sort()).toEqual(['genjutsu', 'ninjutsu']);
    // A lens that finds nothing of its kind leaves it to the nearest.
    expect(readinessShortfall(two, 'rounded', { choose: () => null })?.stat).toBe('ninjutsu');
  });
});

describe('what a fighter brings', () => {
  it('reads a beast partner, a hive user and a summoner by what they bring', () => {
    const partnered = { ...genin({ taijutsu: 10, speed: 9 }), companion: 16 };
    expect(fighterTypeOf(partnered).id).toBe('beast-partner');
    const hived = { ...genin({ chakraControl: 9, reserves: 9 }), hive: 16 };
    expect(fighterTypeOf(hived).id).toBe('hive-user');
    const summoner = { ...genin({ ninjutsu: 9, reserves: 9 }), summons: 18 };
    expect(fighterTypeOf(summoner).id).toBe('summoner');
    // Without them, the same stats read as something else.
    expect(fighterTypeOf(genin({ taijutsu: 10, speed: 9 })).id).not.toBe('beast-partner');
  });

  it('says what is missing of what they bring, but never sets work for it', () => {
    const pup = { ...genin({ taijutsu: 10, speed: 9 }), companion: 9 };
    expect(fighterTypeOf(pup).id).toBe('beast-partner');
    expect(gapOf(pup, 'specialist')).toMatch(/partner who can fight.*beast partner/);
    // The partner grows by its own care: the sensei steers to what training reaches.
    expect(focusOf(pup)).toBeNull();
    const slow = { ...genin({ taijutsu: 10, speed: 4 }), companion: 16 };
    expect(focusOf(slow)).toBe('speed');
  });
});
