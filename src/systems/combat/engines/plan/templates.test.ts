/**
 * Every template the planned fight tells itself with, read from the engine's source, holds to
 * the rules `tell` can't keep by itself (`rules/telling.ts`):
 *
 * - a pronoun comes after a name: no line (a read, a standalone line) opens on "him" or "their"
 *   with no one named before it;
 * - a fighter named twice in a sentence is named the second time by pronoun ("…, and {t.they}"),
 *   save a possessive, which `tell` makes the pronoun itself;
 * - no "you" written into the words: the player is "you" only through a slot, so a watched bout
 *   tells them by name;
 * - a verb after a fighter's subject pronoun agrees with the pronoun (`{a.they} land{a.ps}`,
 *   `{a.they}{a.'s}`), never with the name (`{a.they} {a.is}` is "they is").
 */

const SOURCES: Readonly<Record<string, string>> = import.meta.glob(
  ['./**/*.ts', '!./**/*.test.ts'],
  { query: '?raw', import: 'default', eager: true },
);

const PRONOUN_FORMS = ['they', 'them', 'their', 'theirs', 'themself', 'ps', "'s"];
const SLOT = /\{([a-z]+)(?:\.([a-z']+))?\}/g;
const SENTENCE = /(?:\{[^}]*\}|[^.!?{])+(?:[.!?]+|$)/g;
/** A subject pronoun followed by a verb ending that agrees with the name instead. */
const NAME_AGREEING_AFTER_PRONOUN = /\{([a-z]+)\.they\} ?[a-z’']*\{\1\.(s|es|is|was|has|does)\}/g;

/** The source with its comments taken out, so doc comments' examples aren't read as lines. */
function code(source: string): string {
  return source.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');
}

/** String literals that hold a template slot (not a `${}` interpolation alone). */
function templatesIn(source: string): string[] {
  const strings = [...code(source).matchAll(/(['"`])((?:\\.|(?!\1)[^\\])*)\1/g)];
  return strings.map((m) => m[2] ?? '').filter((s) => /(^|[^$])\{[a-z]+[.}]/.test(s));
}

/** What breaks the rules in one template, if anything. */
function problems(template: string): string[] {
  const found: string[] = [];
  const named = new Set<string>();
  for (const [sentence] of template.matchAll(SENTENCE)) {
    const here = new Set<string>();
    for (const [, key = '', form] of sentence.matchAll(SLOT)) {
      if (form && PRONOUN_FORMS.includes(form) && !named.has(key)) {
        found.push(`{${key}.${form}} with no one named before it`);
      }
      if (form === undefined && here.has(key)) found.push(`{${key}} named twice in a sentence`);
      if (form === undefined || form === 'poss') {
        here.add(key);
        named.add(key);
      }
    }
  }
  for (const [slip] of template.matchAll(NAME_AGREEING_AFTER_PRONOUN)) {
    found.push(`${slip}: a verb after a pronoun agreeing with the name`);
  }
  if (/\b[Yy]ou(r|rs|rself)?\b/.test(template.replace(/\$\{[^}]*\}/g, ''))) {
    found.push('"you" written into the words');
  }
  return found;
}

describe('the planned fight’s templates', () => {
  const all = Object.entries(SOURCES).flatMap(([file, source]) =>
    templatesIn(source).map((template) => ({ file, template })),
  );

  it('are found: the check reads the engine’s lines', () => {
    expect(all.length).toBeGreaterThan(300);
  });

  it('name before they use a pronoun, name once a sentence, and never write in "you"', () => {
    const broken = all.flatMap(({ file, template }) =>
      problems(template).map((p) => `${file}: ${p}: ${template}`),
    );
    expect(broken).toEqual([]);
  });

  it('catch what they are meant to', () => {
    expect(problems('That round went badly for {a.them}.')).toHaveLength(1);
    expect(problems('{a} reach{a.es} for {t}, and {t} {t.is} not there.')).toHaveLength(1);
    expect(problems('{f} shift{f.s} {f.their} stance, ready for you in some new way.')).toEqual([
      '"you" written into the words',
    ]);
    expect(problems('{a} find{a.s} the strength, and {a.poss} {what} lands.')).toEqual([]);
    expect(problems('{a} release{a.s} {s} before {s.they} {s.is} lost.')).toHaveLength(1);
    expect(problems('{a} strike{a.s} as {a.they} land{a.s}.')).toHaveLength(1);
    expect(problems('{a} strike{a.s} as {a.they} land{a.ps}.')).toEqual([]);
  });
});
