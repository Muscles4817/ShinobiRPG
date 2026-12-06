import { writeFileSync } from 'node:fs';

import { contextForPack } from '@/game';
import { tagsOf } from '@/systems/combat';

import { suggestDelivery } from './words';

/**
 * The techniques whose written delivery their words seem to disagree with, for a person to look at
 * again (`docs/design/technique-tags.md`). The words are only a hint (`words.ts`): most of these
 * are right as written. Writes `REVIEW.md` beside this file:
 * `npx vitest run --config prototypes/technique-tags/vitest.config.ts`.
 */

const OUT = new URL('./REVIEW.md', import.meta.url);

function rows(packId: string): string[] {
  const ctx = contextForPack(packId);
  if (!ctx) return [];
  // Only what was written: what a technique's verbs or art settle has nothing to look at again.
  return ctx.content.techniques.all
    .filter((t) => t.tags?.delivery !== undefined)
    .map((t) => ({ t, written: tagsOf(t).delivery[0], hint: suggestDelivery(t) }))
    .filter(({ written, hint }) => hint !== null && hint !== written)
    .sort((a, b) => a.t.discipline.localeCompare(b.t.discipline) || a.t.id.localeCompare(b.t.id))
    .map(({ t, written, hint }) => {
      const text = t.description.replace(/\|/g, '/');
      return `| ${t.name} (\`${t.id}\`) | ${t.discipline} | ${written} | ${hint} | ${text} |`;
    });
}

it('lists where the words disagree', () => {
  const sections = ['naruto', 'original'].map((pack) => {
    const lines = rows(pack);
    return [
      `## ${pack} (${lines.length} to look at)`,
      '',
      '| Technique | Art | Written | Words hint | Description |',
      '| --- | --- | --- | --- | --- |',
      ...lines,
    ].join('\n');
  });
  const head = [
    '# Technique tags: where the words disagree',
    '',
    'Each technique below reaches as its written delivery says, while its words hint at another.',
    'The words are often wrong; this is only a list to look at again.',
    '',
  ].join('\n');
  writeFileSync(OUT, `${head}\n${sections.join('\n\n')}\n`);
  expect(sections.length).toBe(2);
});
