import { readingOf } from '@/systems/combat';
import { deliverySuitsArt, type TechniqueDef, type Verb } from '@/systems/techniques';

import type { ContentPack } from './types';

/**
 * Every technique says how it works (`systems/techniques/tags.ts`): how it reaches its target is
 * settled by its structure or written by hand, never guessed from its art, and suits its art; one
 * that hurts or hinders reads to what it does when it lands, and a technique that only follows
 * another names one the pack has.
 */
/** Verbs that hurt or hinder a foe. */
const AT_A_FOE: ReadonlySet<Verb> = new Set([
  'damage',
  'area',
  'break',
  'daze',
  'seal',
  'pin',
  'confuse',
  'knock',
  'drain',
  'afflict',
  'trap',
]);

function atAFoe(t: TechniqueDef): boolean {
  return t.effects.some((e) => AT_A_FOE.has(e.verb));
}

export function validateTags(pack: ContentPack): string[] {
  const ids = new Set(pack.techniques.map((t) => t.id));
  return pack.techniques.flatMap((t) => {
    const reading = readingOf(t);
    const { tags } = reading;
    const problems: string[] = [];
    if (tags.delivery.length === 0) problems.push(`technique "${t.id}" has no delivery`);
    if (!reading.sure) {
      problems.push(`technique "${t.id}" doesn't say how it reaches (write its tags.delivery)`);
    }
    const unsuited = tags.delivery.filter((d) => !deliverySuitsArt(t.discipline, d));
    if (unsuited.length > 0) {
      problems.push(`technique "${t.id}" reaches as ${unsuited.join(', ')}, unsuited to its art`);
    }
    if (atAFoe(t) && tags.lands.length === 0) {
      problems.push(`technique "${t.id}" hurts or hinders but lands as nothing`);
    }
    const follows = tags.execution.follows;
    if (follows !== undefined && !ids.has(follows)) {
      problems.push(`technique "${t.id}" follows unknown technique "${follows}"`);
    }
    return problems;
  });
}
