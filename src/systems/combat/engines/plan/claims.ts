import { claimLine } from '../../rules/claims';
import type { Cast, Told } from '../../rules/telling';
import type { LowPool, NarrationCause, ToldClaims } from '../../storyContract';

/**
 * What a template's words claim of the fight, declared beside the words (never read from them):
 * that someone moved or held their ground, that a hit met no guard, that someone is running low on a pool (which
 * one, of whom), why it went as it did, whom it speaks to, that it points back at the line
 * before, that it tells a fall. A template that claims nothing is a plain string. The chooser
 * (`fresh.ts`) passes over a template whose claims the moment's facts don't bear out, and the
 * told line carries its claims, resolved to the fighters they are about (`ToldClaims`), so the
 * honesty check holds every one against the fight (`src/test/bench/honesty.ts`).
 */

export interface Claims {
  /** The fighter in this slot moved: their distance from someone changed. */
  readonly moved?: string;
  /** The fighter in this slot held their ground: no distance of theirs changed. */
  readonly stayed?: string;
  readonly unguarded?: true;
  /** A pool running low, of the fighter in slot `of` (`a` when unsaid). */
  readonly low?: { readonly pool: LowPool; readonly of?: string };
  readonly cause?: readonly NarrationCause[];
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
 * the hit met a guard, the stamped cause, whether the beat moves someone, and who is down. A
 * fact left unsaid bears out no claim.
 */
export interface Facts {
  readonly low?: Readonly<Record<string, readonly LowPool[]>>;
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
    (!claims.stayed || facts.moving === false) &&
    (!claims.unguarded || facts.guarded === false) &&
    lowHolds(claims, cast, facts) &&
    causeHolds(claims, facts) &&
    standingHolds(claims, cast, facts)
  );
}

/** A template's claims, about the fighters the cast fills its slots with. */
function resolved(claims: Claims, cast: Cast): ToldClaims {
  const { low, standing, moved, stayed, ...rest } = claims;
  const who = low ? slotOf(cast, low.of ?? 'a') : null;
  const up = standing ? slotOf(cast, standing) : null;
  const mover = moved ? slotOf(cast, moved) : null;
  const still = stayed ? slotOf(cast, stayed) : null;
  return {
    ...rest,
    ...(low && who ? { low: { pool: low.pool, who: who.id } } : {}),
    ...(up ? { standing: up.id } : {}),
    ...(mover ? { moved: mover.id } : {}),
    ...(still ? { stayed: still.id } : {}),
  };
}

/**
 * A told line, with what its template claims; `unfit` when no template of its bank fit the
 * moment, so the honesty check fails on it rather than a false claim going by unseen.
 */
export function withClaims(line: string, template: Template, cast: Cast, unfit = false): string {
  const claims = typeof template === 'string' ? {} : resolved(template.claims, cast);
  const told = unfit ? { ...claims, unfit: true as const } : claims;
  return Object.keys(told).length === 0 ? line : claimLine(line, told);
}
