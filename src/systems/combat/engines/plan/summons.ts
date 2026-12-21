import { setHealth } from './health';
import { joinedBeside } from './groups';
import { alive } from '../../rules/body';
import { drivenAttributes } from '../../rules/puppets';
import { threadsTaken } from './puppets';
import { readsInTheMoment } from './judgement';
import { claimLine } from '../../rules/claims';
import { harmLine } from '../../rules/narration';
import { tell } from '../../rules/telling';
import type { CombatCall, SummonFate } from '../../contract';
import { mindOf } from '../../rules/minds';
import { answers } from './calls';
import { withOneMind } from './oneMind';
import { pooledAfter, pooledFrom } from './pooled';
import { perchesKept, perchOn, perchUpkeep } from './perching';
import {
  calledFighter,
  fighterIn,
  patch,
  paying,
  say,
  type PlanFighter,
  type Round,
} from './state';

/**
 * Summons in a planned fight (`docs/design/retinue-plan.md`): a summoning technique calls a full
 * body onto its caller's side, in the front row, fighting by its own mind with a plan of its own
 * (`summonPlans.ts`), from the next exchange; a puppet's maker steps back behind it. Its caller pays any blood price at once and its upkeep in chakra at the
 * end of every exchange it stays. It goes home when they can't pay, when it falls, or when they
 * do; how it went is kept on the caller for the outcome. A summon hurt badly enough goes before it
 * falls (`BROKEN_SHARE`), and won't answer again this fight; a caller who reads the fight sends one
 * home hurt to save it (`SAVED_SHARE`), and lets one go to spare chakra it can't keep paying for
 * (`UPKEEP_HORIZON`), so a summoner calls and unsummons what the fight needs. Sage toads perch on
 * their caller as they answer (`perching.ts`), and are paid for there.
 */

type Fighter = PlanFighter;

/** A blood price never takes the caller's last breath. */
const BLOOD_FLOOR = 1;
/** Hurt to this share of its health, a summon can't fight on: it goes, lost for the fight. */
export const BROKEN_SHARE = 0.25;
/** Hurt to this share, a caller who reads the fight sends it home before it is lost. */
export const SAVED_SHARE = 0.45;
/** Exchanges of upkeep a caller who reads the fight wants in hand for what they keep out. */
export const UPKEEP_HORIZON = 3;

function summonId(fighters: readonly PlanFighter[], callerId: string, callId: string): string {
  const base = `${callerId}~${callId}`;
  const earlier = fighters.filter((f) => f.id.startsWith(base)).length;
  return earlier === 0 ? base : `${base}~${earlier + 1}`;
}

function summoned(round: Round, caller: Fighter, call: CombatCall): Fighter {
  const body = calledFighter(call.body, caller.side);
  const fighter: Fighter = {
    ...body,
    id: summonId(round.fighters, caller.id, call.id),
    row: 'front',
    summoner: caller.id,
    callId: call.id,
    upkeep: call.upkeep,
    // A puppet moves and strikes with its master's hands and sees by their eyes.
    ...(call.puppet
      ? { puppet: true as const, attributes: drivenAttributes(body.attributes, caller.attributes) }
      : {}),
    ...(call.worn ? { worn: true as const } : {}),
    ...(call.mount ? { mount: true as const } : {}),
    // A body of its caller's mind thinks and aims as they do (`sharedMind.ts`).
    ...(call.shared ? { mind: { id: mindOf(caller) } } : {}),
    // A body with no chakra of its own holds what its caller holds (`pooled.ts`).
    ...(call.pooled ? pooledFrom(caller) : {}),
  };
  // Its plan is made as the exchange ends, before its first turn (`summonPlans.ts`).
  return fighter;
}

/**
 * A called body on the field beside its caller, and the caller marked as keeping it out: what a
 * summoning does, and what a fight opens with for a body that is `present` (`present.ts`).
 */
export function placed(round: Round, caller: Fighter, call: CombatCall): Round {
  const body = summoned(round, caller, call);
  const out = [...(caller.summonsOut ?? []), call.id];
  // A puppeteer steps back behind what they unsealed and works it from there.
  const row = call.puppet ? { row: 'back' as const } : {};
  const fighters = round.fighters.map((f) =>
    f.id === caller.id ? { ...f, summonsOut: out, ...row } : f,
  );
  // A body of its caller's mind thinks as sharply as they do (`oneMind.ts`).
  const all = call.shared ? withOneMind([...fighters, body]) : [...fighters, body];
  return {
    ...round,
    fighters: all,
    ...joinedBeside({ ...round, fighters: all }, [body.id], caller),
  };
}

/** The caller's turn on a summoning technique: the body answers, if they hold the call. */
export function callSummon(round: Round, actor: PlanFighter, callId: string): Round {
  const caller: Fighter = actor;
  const call = caller.calls?.find((c) => c.id === callId);
  if (!call || !answers(caller, callId)) {
    return say(round, tell('{a.poss} summoning finds nothing to answer it.', { a: actor }));
  }
  // A sage toad lands on its caller's shoulder, never on the field (`perching.ts`).
  if (call.perch) return perchOn(round, caller, summoned(round, caller, call));
  const blood = Math.min(call.bloodPrice ?? 0, Math.max(0, caller.health - BLOOD_FLOOR));
  // The blood is paid, then the body comes: each told as it happens.
  const paid = harmLine(tell('{a} pay{a.s} in blood.', { a: actor }), blood);
  const bled = setHealth(round, caller.id, caller.health - blood, { cause: 'price' });
  const after = blood > 0 ? say(bled, paid) : round;
  const answered = placed(after, fighterIn(after, caller.id) ?? caller, call);
  const body = answered.fighters[answered.fighters.length - 1] ?? caller;
  return say(answered, tell(call.puppet ? PUPPET_CALL : SUMMON_CALL, { a: actor, b: body }));
}

const SUMMON_CALL = '{a} slam{a.s} a palm down, and {b} answers the call in a burst of smoke.';
const PUPPET_CALL =
  '{a} snap{a.s} a scroll open, and {b} unfolds out of it, chakra threads running to {b.their} joints.';

/** Why a summon goes, and whether it is lost for the fight. */
interface Going {
  readonly fate: SummonFate;
  readonly lost: boolean;
  /** Its caller sent it home hurt, before it could be lost. */
  readonly saved?: true;
  /** What is said of its going, in place of the usual line (sent home to spare chakra). */
  readonly told?: string;
}

function hurtTo(summon: Fighter, share: number): boolean {
  return summon.health <= summon.maxHealth * share;
}

/** Why a summon goes home now, or null while it stays. */
function goingHome(round: Round, summon: Fighter): Going | null {
  const caller: Fighter | undefined = summon.summoner
    ? fighterIn(round, summon.summoner)
    : undefined;
  // A puppet has no home to go to, and a body of its caller's mind no fear of its own: each
  // fights until it falls.
  const fearless = summon.puppet === true || summon.mind !== undefined;
  if (!alive(summon) || (!fearless && hurtTo(summon, BROKEN_SHARE))) {
    return { fate: 'fell', lost: true };
  }
  if (!caller || !alive(caller)) return { fate: 'sent-home', lost: false };
  if (!fearless && readsInTheMoment(caller) && hurtTo(summon, SAVED_SHARE)) {
    return { fate: 'sent-home', lost: true, saved: true };
  }
  return caller.chakra < (summon.upkeep ?? 0) ? { fate: 'sent-home', lost: false } : null;
}

const HOME_LINES: Readonly<Record<SummonFate, string>> = {
  stayed: '{s} stay{s.s} to the end.',
  fell: '{s} {s.is} beaten and vanish{s.es} in a puff of smoke.',
  'sent-home': '{s} vanish{s.es} in a puff of smoke, back where {s.they} came from.',
};

/** A puppet has nowhere to go home to: it drops where it stands. */
const PUPPET_LINES: Readonly<Record<SummonFate, string>> = {
  stayed: HOME_LINES.stayed,
  fell: '{s} clatter{s.s} apart, the threads gone slack.',
  'sent-home': '{s} drop{s.s} in a heap as the threads to {s.them} give out.',
};

const SAVED_LINE =
  "{a} release{a.s} {s} before {s.they}{s.'s} lost: a puff of smoke, and {s.they}{s.'s} gone.";
const SPARED_LINE = '{a} let{a.s} {s} go home in a puff of smoke, to spare {a.their} chakra.';

function leaves(round: Round, summon: Fighter, going: Going): Round {
  const { fate } = going;
  const callerId = summon.summoner ?? '';
  const callId = summon.callId ?? '';
  const caller = fighterIn(round, callerId);
  const fighters = round.fighters
    .filter((f) => f.id !== summon.id)
    .map((f) => {
      if (f.id !== callerId) return f;
      const caller: Fighter = f;
      const lost = caller.summonsLost ?? [];
      return {
        ...f,
        summonsOut: (caller.summonsOut ?? []).filter((id) => id !== callId),
        summonFates: { ...caller.summonFates, [callId]: fate },
        summonShares: { ...caller.summonShares, [callId]: shareLeft(summon) },
        ...(going.lost && !lost.includes(callId) ? { summonsLost: [...lost, callId] } : {}),
      };
    });
  const lines = summon.puppet ? PUPPET_LINES : HOME_LINES;
  const line =
    going.told ??
    (going.saved && caller
      ? tell(SAVED_LINE, { a: caller, s: summon })
      : tell(lines[fate], { s: summon }));
  // It tells their going, so it may speak of one already beaten.
  return say({ ...round, fighters }, claimLine(line, { fallen: true }));
}

function upkeepPaid(round: Round, summon: Fighter): Round {
  const callerId = summon.summoner;
  const caller = callerId ? fighterIn(round, callerId) : undefined;
  if (!caller || !callerId) return round;
  return {
    ...round,
    fighters: patch(round.fighters, callerId, paying(caller, summon.upkeep ?? 0)),
  };
}

/** The fighters a caller's upkeep is reckoned among. */
interface Table {
  readonly fighters: readonly PlanFighter[];
}

/** Summons a caller has on the field now, smallest body first. */
function onField(round: Round, callerId: string): Fighter[] {
  return round.fighters
    .filter((f: Fighter) => f.summoner === callerId && !f.puppet)
    .sort((a, b) => a.maxHealth - b.maxHealth);
}

/** What a caller pays each exchange for everything they keep out, perched toads included. */
export function upkeepOut(round: Table, caller: Fighter): number {
  const fielded = round.fighters
    .filter((f: Fighter) => f.summoner === caller.id)
    .reduce((sum, f: Fighter) => sum + (f.upkeep ?? 0), 0);
  return fielded + perchUpkeep(caller);
}

/**
 * A caller who reads the fight, short of the chakra to keep everything out a few exchanges more,
 * lets the smallest go home (it may come again): spending chakra on what the fight needs.
 */
function spared(round: Round, callerId: string): Round {
  const caller: Fighter | undefined = fighterIn(round, callerId);
  if (!caller || !alive(caller) || !readsInTheMoment(caller)) return round;
  const out = onField(round, callerId);
  const [smallest] = out;
  if (!smallest || out.length < 2) return round;
  if (caller.chakra >= upkeepOut(round, caller) * UPKEEP_HORIZON) return round;
  // Sent home quietly: the line that says why is its going.
  const told = tell(SPARED_LINE, { a: caller, s: smallest });
  return leaves(round, smallest, { fate: 'sent-home', lost: false, told });
}

/** At the end of an exchange: each summon out goes home, or its caller pays to keep it. */
export function summonsAfter(round: Round): Round {
  const out = round.fighters.filter((f: Fighter) => f.summoner !== undefined);
  const kept = out.reduce((now, s) => {
    const summon = now.fighters.find((f) => f.id === s.id);
    if (!summon) return now;
    const going = goingHome(now, summon);
    return going ? leaves(now, summon, going) : upkeepPaid(now, summon);
  }, round);
  const callers = [...new Set(out.map((s: Fighter) => s.summoner ?? ''))];
  // Puppets given fresh threads this exchange are worked again from the next (`puppets.ts`).
  return pooledAfter(threadsTaken(perchesKept(callers.reduce(spared, kept))));
}

/** The share of its health a body has left, 0 when beaten. */
function shareLeft(body: Fighter): number {
  return body.maxHealth > 0 ? Math.max(0, body.health) / body.maxHealth : 0;
}

/** What share of its health each body the fighter called ended with, those still out included. */
export function summonSharesOf(
  fighter: PlanFighter,
  fighters: readonly PlanFighter[],
): Record<string, number> {
  const out = fighters.filter((f) => f.summoner === fighter.id && f.callId !== undefined);
  const still = Object.fromEntries(out.map((f) => [f.callId ?? '', shareLeft(f)]));
  return { ...fighter.summonShares, ...still };
}

/** How each summon the fighter called ended its part, including those still out. */
export function summonFatesOf(fighter: PlanFighter): Record<string, SummonFate> {
  const caller: Fighter = fighter;
  const stayed = Object.fromEntries((caller.summonsOut ?? []).map((id) => [id, 'stayed' as const]));
  return { ...caller.summonFates, ...stayed };
}
