import { claimLine } from '../../rules/claims';
import type { Cast, Told } from '../../rules/telling';
import type { LowPool, NarrationCause, ToldClaims } from '../../storyContract';

/**
 * What a template's words claim of the fight, declared beside the words (never read from them):
 * that someone moved, that a hit met no guard, that someone is running low on a pool (which
 * one, of whom), why it went as it did, whom it speaks to, that it points back at the line
 * before, that it tells a fall. A template that claims nothing is a plain string. The chooser
 * (`fresh.ts`) passes over a template whose claims the moment's facts don't bear out, and the
 * told line carries its claims, resolved to the fighters they are about (`ToldClaims`), so the
 * honesty check holds every one against the fight (`src/test/bench/honesty.ts`).
 */

export interface Claims {
  readonly moved?: true;
  readonly unguarded?: true;
  /** A pool running low, of the fighter in slot `of` (`a` when unsaid). */
  readonly low?: { readonly pool: LowPool; readonly of?: string };
  readonly cause?: readonly NarrationCause[];
  readonly pov?: 'second' | 'third';
  readonly pointsBack?: true;
  readonly fallen?: true;
  /** The fighter in this slot is still on their feet. */
  readonly standing?: string;
}

export interface Claimed {
  readonly text: string;
  readonly claims: Claims;
}

/** A line's words, with what they claim when they claim anything. */
export type Template = string | Claimed;

export const claimed = (text: string, claims: Claims): Claimed => ({ text, claims });

export function textOf(template: Template): string {
  return typeof template === 'string' ? template : template.text;
}

export function claimsOf(template: Template): Claims {
  return typeof template === 'string' ? {} : template.claims;
}

/**
 * What the moment knows that a template may claim: each fighter's pools running low, whether
 * the story speaks to a "you", whether the hit met a guard, the stamped cause, and whether the
 * beat moves someone. A fact left unsaid bears out no claim.
 */
export interface Facts {
  readonly low?: Readonly<Record<string, readonly LowPool[]>>;
  readonly second?: boolean;
  readonly guarded?: boolean;
  readonly cause?: NarrationCause | null;
  readonly moving?: boolean;
  /** Who is down. */
  readonly down?: readonly string[];
}

function isTold(value: Cast[string] | undefined): value is Told {
  return typeof value === 'object' && !Array.isArray(value);
}

function slotOf(cast: Cast, key: string): Told | null {
  const value = cast[key];
  return isTold(value) ? value : null;
}

function lowHolds(claims: Claims, cast: Cast, facts: Facts): boolean {
  if (!claims.low) return true;
  const who = slotOf(cast, claims.low.of ?? 'a');
  return who !== null && (facts.low?.[who.id] ?? []).includes(claims.low.pool);
}

function causeHolds(claims: Claims, facts: Facts): boolean {
  return !claims.cause || (!!facts.cause && claims.cause.includes(facts.cause));
}

function povHolds(claims: Claims, facts: Facts): boolean {
  return !claims.pov || (claims.pov === 'second') === (facts.second ?? false);
}

function standingHolds(claims: Claims, cast: Cast, facts: Facts): boolean {
  if (!claims.standing) return true;
  const who = slotOf(cast, claims.standing);
  return who !== null && facts.down !== undefined && !facts.down.includes(who.id);
}

/** Whether the moment's facts bear out everything a template claims. */
export function fits(template: Template, cast: Cast, facts: Facts): boolean {
  const claims = claimsOf(template);
  return (
    (!claims.moved || facts.moving === true) &&
    (!claims.unguarded || facts.guarded === false) &&
    lowHolds(claims, cast, facts) &&
    causeHolds(claims, facts) &&
    povHolds(claims, facts) &&
    standingHolds(claims, cast, facts)
  );
}

/** A template's claims, about the fighters the cast fills its slots with. */
function resolved(claims: Claims, cast: Cast): ToldClaims {
  const { low, standing, ...rest } = claims;
  const who = low ? slotOf(cast, low.of ?? 'a') : null;
  const up = standing ? slotOf(cast, standing) : null;
  return {
    ...rest,
    ...(low && who ? { low: { pool: low.pool, who: who.id } } : {}),
    ...(up ? { standing: up.id } : {}),
  };
}

/** A told line, with what its template claims. */
export function withClaims(line: string, template: Template, cast: Cast): string {
  return typeof template === 'string' ? line : claimLine(line, resolved(template.claims, cast));
}
