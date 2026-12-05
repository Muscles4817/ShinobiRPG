import {
  foldEvent,
  NO_STANDING,
  type CombatEvent,
  type StoryStanding,
  type ToldEvent,
} from '@/systems/combat';
import { maxBreath } from '@/systems/combat/rules/breath';
import { LOW_BELOW } from '@/systems/combat/engines/plan/scene';
import type { PlanState } from '@/systems/combat/engines/plan/state';

import { invariantBroken } from './invariant';

/**
 * The honesty invariant: what a line's words claim holds of the fight as it stood when the line
 * was told. Each template declares its claims (`engines/plan/claims.ts`) and the told event
 * carries them; this holds each against the events around it, after every act the benches and
 * the golden fights already play, so it costs no fights of its own:
 *
 * - a line that says someone moved is told in a turn that changed their distance from a foe, and
 *   one that says they held their ground in a turn that changed none of theirs;
 * - no line is told with a template that didn't fit the moment (`unfit`);
 * - a line that says a hit came clean has no guard on it;
 * - a line that says someone is low on a pool is told while that pool is low;
 * - a line that says why carries that cause on its stamp;
 * - a line that points back at the one before is told in the same turn as it;
 * - a line that says someone is on their feet is told while they are;
 * - nothing is told of a fighter already down, but their fall, the fight's close, and the lines
 *   told with the blow that put them down, before their fall is told.
 *
 * A broken claim throws, naming the line.
 */

function fail(what: string, line: ToldEvent, before?: ToldEvent | null): never {
  const after = before ? `\nafter: ${before.text}` : '';
  return invariantBroken('Honesty', `${what}${after}`, line);
}

/** What a pool tops out at for a fighter, as far as the fight's end still knows them. */
function maxOf(plan: PlanState, who: string, pool: string): number | null {
  const f = plan.fighters.find((x) => x.id === who);
  // One who has left the field (a clone popped, a summons gone home) is known by the cast.
  const cast = plan.cast?.find((c) => c.id === who);
  if (!f) return pool === 'health' && cast ? (cast.maxHealth ?? null) : null;
  if (pool === 'health') return f.maxHealth;
  if (pool === 'chakra') return f.maxChakra;
  return pool === 'breath' ? maxBreath(f.attributes) : null;
}

interface Telling {
  readonly plan: PlanState;
  readonly standing: StoryStanding;
  /** The last line told before this one, if any. */
  readonly before: ToldEvent | null;
  /**
   * Who went down since the lines before were told: the lines told together after it (the blow,
   * what its armour kept out) may tell it.
   */
  readonly fellSince: readonly string[];
}

const healthOf = (t: Telling, who: string) => t.standing.pools[who]?.health;

function lowHolds(t: Telling, line: ToldEvent): void {
  const low = line.claims?.low;
  if (!low) return;
  const now = t.standing.pools[low.who]?.[low.pool];
  const max = maxOf(t.plan, low.who, low.pool);
  const gone = !t.plan.fighters.some((f) => f.id === low.who);
  // A body gone from the field by the act's end (a clone, a summons) took its chakra and breath
  // tops with it: those can't be weighed, so they are let be. Anything else unknown fails.
  if (max === null && gone && now !== undefined) return;
  if (now === undefined || max === null) fail(`says ${low.who} is low, of a pool unknown`, line);
  if (now >= max * LOW_BELOW) fail(`says ${low.who} is low on ${low.pool}`, line);
}

function pointsBackHolds(t: Telling, line: ToldEvent): void {
  if (!line.claims?.pointsBack) return;
  const same = t.before && !t.before.divider && t.before.actor === line.actor;
  if (!same || line.actor === undefined) fail('points back at a line of another turn', line);
}

/** What the line says of where someone went: that they moved, or held their ground. */
function footingHolds(line: ToldEvent): void {
  const { moved, stayed } = line.claims ?? {};
  const changed = line.moved ?? [];
  if (moved && !changed.includes(moved))
    fail(`says ${moved} moved, and their distance didn’t change`, line);
  if (stayed && changed.includes(stayed))
    fail(`says ${stayed} held their ground, and their distance changed`, line);
}

/** What the line says of the blow it tells: where someone went, that no guard met it. */
function blowHolds(line: ToldEvent): void {
  const claims = line.claims ?? {};
  const reactions = (line.reactions ?? []).map((r) => r.reaction);
  if (claims.unfit) fail('was told with no template that fit the moment', line);
  footingHolds(line);
  if (claims.unguarded && (reactions.includes('guarded') || reactions.includes('guard-broken')))
    fail('says a guarded hit came clean', line);
  if (claims.cause && !claims.cause.some((c) => c === line.cause?.cause))
    fail(`says why, and is stamped ${line.cause?.cause ?? 'with no cause'}`, line);
}

/** What the line says of the fighters: who is low, who is standing. */
function fightersHold(t: Telling, line: ToldEvent): void {
  const standing = line.claims?.standing;
  lowHolds(t, line);
  if (standing === undefined) return;
  const health = healthOf(t, standing);
  if (health === undefined) fail(`says ${standing} is on their feet, and isn’t known`, line);
  if (health <= 0) fail(`says ${standing} is on their feet`, line);
}

function claimsHold(t: Telling, line: ToldEvent): void {
  blowHolds(line);
  fightersHold(t, line);
  pointsBackHolds(t, line);
}

function aboutTheLiving(t: Telling, line: ToldEvent): void {
  if (line.claims?.fallen || line.divider) return;
  for (const who of line.named ?? []) {
    const health = healthOf(t, who);
    if (health === undefined || health > 0 || t.fellSince.includes(who)) continue;
    fail(`tells of ${who}, already down`, line, t.before);
  }
}

/** Where the last full standing at or before `from` opens (else the first), to fold from. */
function standingBefore(story: readonly CombatEvent[], from: number): number {
  for (let i = Math.min(from, story.length - 1); i >= 0; i -= 1) {
    if (story[i]?.kind === 'stand' && story[i - 1]?.kind !== 'stand') return i;
  }
  return story.findIndex((e) => e.kind === 'stand');
}

/** Checks the claims of the lines from `from` on, folding the story from its first standing. */
export function checkHonesty(plan: PlanState, from: number): void {
  const story: readonly CombatEvent[] = plan.story;
  const start = standingBefore(story, from);
  if (start < 0) return;
  let t: Telling = { plan, standing: NO_STANDING, before: null, fellSince: [] };
  story.slice(start).forEach((e, i) => {
    if (e.kind === 'told' && start + i >= from) {
      claimsHold(t, e);
      aboutTheLiving(t, e);
    }
    // A change after a line starts a new batch: the lines told with it come next.
    const fresh = e.kind !== 'told' && story[start + i - 1]?.kind === 'told';
    // Once a line has told someone's fall, the grace for them is over.
    const told = e.kind === 'told' && e.claims?.fallen ? (e.named ?? []) : [];
    const since = (fresh ? [] : t.fellSince).filter((who) => !told.includes(who));
    t = {
      ...t,
      standing: foldEvent(t.standing, e),
      before: e.kind === 'told' ? e : t.before,
      fellSince: e.kind === 'fall' ? [...since, e.who] : since,
    };
  });
}
