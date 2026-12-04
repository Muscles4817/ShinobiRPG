import { toldFrom } from './narration';
import { tell } from './telling';

const you = { id: 'player', name: 'Kaito', called: 'you', grammar: 'you' } as const;
const goran = { id: 'goran', name: 'Gōran', grammar: 'he' } as const;
const wraith = {
  id: 'wraith#0',
  name: 'Storehouse Wraith',
  called: 'the storehouse wraith',
  grammar: 'it',
} as const;
const asuka = { id: 'asuka', name: 'Asuka', grammar: 'they' } as const;

const text = (line: string) => toldFrom(line).text;

describe('telling a fight', () => {
  it('speaks to the player as you, and agrees the verb', () => {
    const line = '{a} search{a.es} the field and find{a.s} no one.';
    expect(text(tell(line, { a: you }))).toBe('You search the field and find no one.');
    expect(text(tell(line, { a: goran }))).toBe('Gōran searches the field and finds no one.');
  });

  it('gives a name a singular verb whatever the pronouns, and the pronouns their own forms', () => {
    const line = '{a} shake{a.s} {a.their} head.';
    expect(text(tell(line, { a: asuka }))).toBe('Asuka shakes their head.');
    expect(text(tell(line, { a: wraith }))).toBe('The storehouse wraith shakes its head.');
    expect(text(tell(line, { a: you }))).toBe('You shake your head.');
  });

  it('owns things in the right words, and capitalises a slot that opens a sentence', () => {
    const line = '{a.poss} strike hits {t}.';
    expect(text(tell(line, { a: wraith, t: you }))).toBe(
      'The storehouse wraith’s strike hits you.',
    );
    expect(text(tell(line, { a: you, t: wraith }))).toBe('Your strike hits the storehouse wraith.');
  });

  it('joins several fighters into one subject', () => {
    const line = '{found} can’t hide from {a.them}.';
    const told = tell(line, { found: [wraith, goran], a: you });
    expect(text(told)).toBe('The storehouse wraith and Gōran can’t hide from you.');
  });

  it('marks whom the line named, in the order it named them', () => {
    const told = tell('{a.poss} strike hits {t}.', { t: wraith, a: you });
    expect(toldFrom(told).named).toEqual(['player', 'wraith#0']);
  });

  it('falls back to the name and "they" for a fighter set up before the story knew them', () => {
    const old = { id: 'bandit', name: 'Bandit' };
    expect(text(tell('{a} reel{a.s} from the blow.', { a: old }))).toBe(
      'Bandit reels from the blow.',
    );
  });

  it('names a fighter again in a sentence by their pronoun, where it is plain whose', () => {
    const sakura = { id: 'sakura', name: 'Sakura', grammar: 'she' } as const;
    const line = '{a} find{a.s} the strength, and {a.poss} {what} grips {t}.';
    expect(text(tell(line, { a: sakura, t: goran, what: 'illusion' }))).toBe(
      'Sakura finds the strength, and her illusion grips Gōran.',
    );
    expect(text(tell(line, { a: you, t: goran, what: 'illusion' }))).toBe(
      'You find the strength, and your illusion grips Gōran.',
    );
    // A new sentence names them again.
    const two = '{a} breathe{a.s} out. {a.poss} hands drop.';
    expect(text(tell(two, { a: sakura }))).toBe('Sakura breathes out. Sakura’s hands drop.');
    // Someone else named between, who would be "his" too: the name stays.
    const crowded = '{t} watch{t.es} {a}, and {a.poss} blade comes.';
    const kai = { id: 'kai', name: 'Kai', grammar: 'he' } as const;
    expect(text(tell(crowded, { a: kai, t: goran }))).toBe(
      'Gōran watches Kai, and Kai’s blade comes.',
    );
    expect(text(tell(crowded, { a: sakura, t: goran }))).toBe(
      'Gōran watches Sakura, and her blade comes.',
    );
  });

  it('names a fighter again where their pronoun would be someone else’s too', () => {
    const thug = { id: 'thug', name: 'Thug', called: 'the thug', grammar: 'he' } as const;
    const line = '{b} hit{b.s} {t} hard, and {t.they} never came back from it.';
    expect(text(tell(line, { b: goran, t: thug }))).toBe(
      'Gōran hits the thug hard, and the thug never came back from it.',
    );
    expect(text(tell(line, { b: you, t: thug }))).toBe(
      'You hit the thug hard, and he never came back from it.',
    );
    // An ending that agrees with the pronoun agrees with the name in its place.
    const feels = '{a} hit{a.s} {t}, and {t.they} feel{t.ps} it.';
    expect(text(tell(feels, { a: goran, t: thug }))).toBe(
      'Gōran hits the thug, and the thug feels it.',
    );
    const set = "{a} hit{a.s} {t} before {t.they}{t.'s} set.";
    expect(text(tell(set, { a: goran, t: thug }))).toBe(
      'Gōran hits the thug before the thug is set.',
    );
  });
});
