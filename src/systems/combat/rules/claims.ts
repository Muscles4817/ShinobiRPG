/**
 * What a line's words claim of the fight (`ToldClaims`), written on the line as it is told and
 * read into its event with the rest (`narration.ts`): whether someone moved, a hit met no guard,
 * someone is running low on a pool, why it went as it did, whom it speaks to, whether it points
 * back at the line before, and whether it tells a fall. The claims are declared on the templates
 * (`engines/plan/claims.ts`), never read from the words. Part of the narration module: only it
 * reads what a line carries.
 */

import {
  LOW_POOLS,
  NARRATION_CAUSES,
  type LowPool,
  type NarrationCause,
  type ToldClaims,
} from '../storyContract';

const CLAIMS_MARKER = /\s*⟦k:([^⟧]*)⟧/g;

const FLAGS = ['moved', 'unguarded', 'pointsBack', 'fallen'] as const;
type Flag = (typeof FLAGS)[number];

function isFlag(word: string): word is Flag {
  return FLAGS.some((f) => f === word);
}

function isPool(word: string | undefined): word is LowPool {
  return LOW_POOLS.some((p) => p === word);
}

function isCause(word: string): word is NarrationCause {
  return NARRATION_CAUSES.some((c) => c === word);
}

function written(claims: ToldClaims): string[] {
  const { low, cause, pov, standing } = claims;
  return [
    ...FLAGS.filter((flag) => claims[flag]),
    ...(standing ? [`standing=${standing}`] : []),
    ...(low ? [`low=${low.pool}|${low.who}`] : []),
    ...(cause ? [`cause=${cause.join('+')}`] : []),
    ...(pov ? [`pov=${pov}`] : []),
  ];
}

/** A line, with what its words claim. */
export function claimLine(text: string, claims: ToldClaims): string {
  const parts = written(claims);
  return parts.length === 0 ? text : `${text} ⟦k:${parts.join(';')}⟧`;
}

function readPart(claims: ToldClaims, part: string): ToldClaims {
  const [key = '', value = ''] = part.split('=');
  if (isFlag(key)) return { ...claims, [key]: true };
  if (key === 'pov' && (value === 'second' || value === 'third')) return { ...claims, pov: value };
  if (key === 'cause') return { ...claims, cause: value.split('+').filter(isCause) };
  if (key === 'standing' && value) return { ...claims, standing: value };
  const [pool, who] = value.split('|');
  return key === 'low' && isPool(pool) && who ? { ...claims, low: { pool, who } } : claims;
}

/** The claims a line carries, if any (a beat may add its own to its template's). */
export function claimsIn(line: string): { readonly claims?: ToldClaims } {
  const parts = [...line.matchAll(CLAIMS_MARKER)].flatMap((m) => (m[1] ?? '').split(';'));
  return parts.length === 0 ? {} : { claims: parts.reduce(readPart, {}) };
}
