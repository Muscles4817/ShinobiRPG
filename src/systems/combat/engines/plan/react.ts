import { counterOn, exposed, type Countered } from './counter';
import { threadsCutBy } from './puppets';
import type { Rng } from '@/core';
import type { Accuracy, AreaSize, Discipline, Element } from '@/systems/techniques';

import { alive } from '../../rules/body';
import { guardScale } from '../../rules/defence';
import { heldGuard } from '../../rules/blades';
import { confuseChance, confusionTurns, HIDDEN_DAMAGE } from '../../rules/conditions';
import { hitTypeOf, type HitType } from '../../rules/hits';
import { wearShroud } from './shrouds';
import { kitDamageScale, packScale, type AttackKind } from '../../rules/kit';
import { harmLine, reactionLine } from '../../rules/narration';
import type { RangeBand } from '../../contract';
import { AREA_RULES, brokenScale, covered, substitutable } from '../../rules/verbs';
import { avoidOdds, blowSkill, type Incoming } from './avoid';
import type { Card } from './cards';
import { readyDefences } from './readiness';
import { defenceKind, noteDefence, noteFared } from './reads';
import { throughClones } from './decoys';
import { substituted, type Swap, type Swapped } from './footwork';
import { walledOff } from './walls';
import { riposteFirst } from './lingering';
import { leapClear } from './leap';
import { weightOf } from './weight';
import { taken, wound } from './wound';
import { committedTo } from './commitment';
import { BRACE_LETS } from '../../rules/commitment';
import { isDazed } from './daze';
import { hitLine, missLine, missWhy, momentOf } from './voice';
import { kitNote } from './kitNote';
import { fighterIn, patch, say, type DefenceKind, type PlanFighter, type Round } from './state';
import { confusedLine } from './sceneVoice';
import { dustGuard } from './dust';
import { shieldUp } from './shield';
import { foundBlindSpot, throughBlindSpot } from './blindSpot';
import { distanceBetween } from './distance';
import { slipCause, slipCauseBeside, withCause } from './causes';
import type { Approach } from '../../rules/tags';

/**
 * A blow meets the avoid roll (`avoid.ts`: anyone slips some, a ready Dodge many more), unless
 * its technique already made it. Then the defence a fighter keeps ready at a distance
 * (`readiness.ts`) reacts on its own: a substitution escapes it, Guard softens it (guard); see
 * `rules/defence.ts`. A dazed fighter can only guard, and a break goes straight through a guard.
 * Kits shape every hit: armour and spirits shrug off some kinds of attack (less of a break),
 * packs hit harder together, hidden attackers harder still, illusionists' hits confuse, and
 * cowards run. Before any of it, a counter waiting for this kind of blow meets it (`counter.ts`)
 * and a clone may take the blow instead (`decoys.ts`).
 */

export interface Blow {
  readonly raw: number;
  /** What hit, for the narration ("strike", "Fireball"). */
  readonly what: string;
  /** Can be slipped at all once it is on its way (genjutsu is noticed or not, never slipped). */
  readonly dodgeable: boolean;
  /** Hand-to-hand and blades can be countered up close. */
  readonly physical: boolean;
  /** Blow, blade, jutsu or seal: what armour and spirits care about. */
  readonly kind: AttackKind;
  /** A break: goes through a guard, and through part of armour and a spirit's form. */
  readonly breaks?: boolean;
  /** The art behind a technique's hit (a substitution can't swap out of a genjutsu). */
  readonly discipline?: Discipline;
  /** The technique's element, which an elemental wall meets (`footwork.ts`). */
  readonly element?: Element;
  /** How it came, for the story of a defence against it (`rules/tags/approach.ts`). */
  readonly came?: Approach;
  /** A technique's hit: a waiting counter met the technique as it was used (`jutsu.ts`). */
  readonly technique?: true;
  /** An area hit: bursts every clone and still reaches its target (`decoys.ts`). */
  readonly area?: boolean;
  /** How much ground an area hit covers: wider is harder to slip and beats a plain Guard. */
  readonly areaSize?: AreaSize;
  /** Share of a guard it goes through (knuckles, a sundering weapon: `rules/weapons.ts`). */
  readonly pierce?: number;
  /** The hurt it does, when its weapon says (`rules/hits.ts`); else read from its kind. */
  readonly hit?: HitType;
  /** How hard it is to slip (a technique's accuracy; steady when unset). */
  readonly accuracy?: Accuracy;
  /**
   * A later blow of a flurry: a Guard or a Counter has already met the first, so only a Dodge
   * (each blow on its own) stands in its way.
   */
  readonly followUp?: true;
  /** Its technique already made the avoid roll and reached the target (`jutsu.ts`). */
  readonly reached?: true;
  /**
   * A light blow: a rush's as its thrower lands (`rushing.ts`), a volley's shuriken (`arms.ts`).
   * A ready substitution isn't spent on it.
   */
  readonly light?: true;
}

export interface Hit {
  readonly attacker: PlanFighter;
  readonly target: PlanFighter;
  readonly blow: Blow;
  readonly rng: Rng;
}

/** A Guard meets a blow's first hit, unless it is an area too wide to raise your arms against. */
function guardMeets(blow: Blow): boolean {
  if (blow.followUp) return false;
  return blow.areaSize === undefined || AREA_RULES[blow.areaSize].guardHolds;
}

/**
 * Damage after the defender's kit, the attacker's pack and whether they strike from hiding (or
 * from a field that covers them).
 */
function kitted(round: Round, attacker: PlanFighter, defender: PlanFighter, blow: Blow): number {
  const unseen = attacker.hidden || covered(round.field, attacker, defender);
  const hidden = unseen ? HIDDEN_DAMAGE : 1;
  const pack = packScale(attacker, round.fighters);
  const kit = kitDamageScale(defender, blow.kind, hitTypeOf(blow));
  return blow.raw * (blow.breaks ? brokenScale(kit) : kit) * pack * hidden;
}

function confuse(round: Round, { attacker, target, rng }: Hit): Round {
  const chance = confuseChance(attacker, target);
  const struck = fighterIn(round, target.id);
  if (chance <= 0 || !struck || !alive(struck) || !rng.chance(chance)) return round;
  return say(
    {
      ...round,
      fighters: patch(round.fighters, target.id, { confused: confusionTurns(attacker, target) }),
    },
    // Said as the attacker's illusion riding their blow (`illusionist`), with that as its cause.
    withCause(
      confusedLine(momentOf(round, target.id), target, attacker),
      'carried-illusion',
      attacker.id,
    ),
  );
}

/**
 * What a Guard lets through of this blow: a guarding weapon in hand (a greatsword, a staff)
 * catches more, and a piercing weapon goes partly through it.
 */
function guardLets(attacker: PlanFighter, target: PlanFighter, blow: Blow): number {
  const kept = guardScale(attacker, target) * dustGuard(target) * (1 - heldGuard(target));
  return kept + (1 - kept) * (blow.pierce ?? 0);
}

/** How a hit meets a guard: a ready Guard, a Brace, both, or neither. */
interface Guarding {
  readonly guarded: boolean;
  /** A break went through a ready Guard. */
  readonly smashed: boolean;
  /** Share of the hit that gets through. */
  readonly lets: number;
}

function guardOn({ attacker, target, blow }: Hit, guardReady: boolean): Guarding {
  const guarding = guardReady && guardMeets(blow);
  // A Brace stands firm against every physical blow, a flurry's later ones too; a break goes
  // through it as through a Guard.
  const braced = committedTo(target, 'brace') && blow.physical && !blow.breaks;
  const guarded = (guarding && !blow.breaks) || braced;
  const lets = guarded ? guardLets(attacker, target, blow) * (braced ? BRACE_LETS : 1) : 1;
  return { guarded, smashed: guarding && blow.breaks === true, lets };
}

type Ready = (kind: 'guard' | 'dodge') => boolean;

interface Evasion {
  /** The round with the blow slipped, or null when it still lands. */
  readonly slipped: Round | null;
  /** A ready Dodge tried for it. */
  readonly tried: boolean;
}

/** A plain blow (or a flurry's later blow) on its way. */
function blowIncoming({ attacker, target, blow }: Hit): Incoming {
  return {
    form: 'blow',
    attacker,
    target,
    threat: blow.raw / Math.max(1, target.maxHealth),
    ...(blow.physical ? { paceSpeed: attacker.attributes.speed } : {}),
    skill: blowSkill(attacker, blow.kind, !blow.physical),
    ...(blow.discipline ? { discipline: blow.discipline } : {}),
    ...(blow.accuracy ? { accuracy: blow.accuracy } : {}),
    ...(blow.areaSize ? { areaSize: blow.areaSize } : {}),
  };
}

/** The avoid roll against one blow (`avoid.ts`), unless its technique already made it. */
function evade(round: Round, hit: Hit, has: Ready): Evasion {
  const { attacker, target, blow, rng } = hit;
  const able = blow.dodgeable && !isDazed(target);
  // A Dodge (or an Evade) that tried for the technique this blow comes with is told trying for
  // the blow.
  const tried = able && (has('dodge') || committedTo(target, 'evade'));
  const avoid = able && !blow.reached ? avoidOdds(round, blowIncoming(hit)) : 0;
  if (avoid <= 0 || !rng.chance(avoid)) return { slipped: null, tried };
  const slip = { target, attacker, what: blow.what, ...(blow.came ? { came: blow.came } : {}) };
  // The cause first, then words that say it (`voice.ts`).
  const why = slipCause(round, blowIncoming(hit));
  const cause = slipCauseBeside(why, tried);
  const line = missLine(momentOf(round, target.id), missWhy(why, tried), slip, cause);
  // Anyone slips some blows; a ready Dodge is shown reacting, any other slip as a miss.
  const reacted = reactionLine(
    line,
    { by: target.id, on: attacker.id },
    tried ? 'dodged' : 'missed',
  );
  const told = withCause(reacted, cause, attacker.id);
  // A ready Dodge may leap clear of the blow (`leap.ts`); an Evade or a plain slip stays put.
  const said = say(round, told);
  const weight = weightOf(blowIncoming(hit));
  const leapt = tried && has('dodge') ? leapClear(said, target, { attacker, weight, rng }) : said;
  return { slipped: leapt, tried };
}

/** A Counter answers a hand-to-hand blow up close, if the attacker is in reach. */
/** The defence a blow brings into play, as onlookers see it; none when it can't answer it. */
function shown(ready: readonly Card[], blow: Blow, band: RangeBand): DefenceKind | null {
  const [kept] = ready;
  const kind = kept ? defenceKind(kept) : null;
  switch (kind) {
    case 'guard':
      return blow.followUp ? null : kind;
    case 'dodge':
      return blow.dodgeable ? kind : null;
    case 'counter':
      return blow.physical && band === 'close' ? kind : null;
    case 'swap':
    case 'spin':
      return substitutable(blow.discipline) ? kind : null;
    case null:
      return null;
  }
}

/** What a substitution sees coming: who, what, its art and its element. */
function swapOf({ attacker, target, blow }: Hit): Swap {
  return {
    target,
    attacker,
    what: blow.what,
    discipline: blow.discipline,
    ...(blow.element ? { element: blow.element } : {}),
    ...(blow.came ? { came: blow.came } : {}),
  };
}

/**
 * A ready substitution's answer, else a teammate's wall's (`walls.ts`): escaped, or the round the
 * hit lands in (a wall may break).
 */
function throughSwap(round: Round, ready: readonly Card[], hit: Hit): Swapped & Sheltering {
  const swap = swapOf(hit);
  const own = substituted(round, ready, swap);
  if (own) return own;
  const walled = walledOff(round, swap);
  return walled ? { ...walled, sheltered: true } : { round, escaped: false };
}

/** A mate's wall answered the hit: the target's own defence did nothing to it. */
interface Sheltering {
  readonly sheltered?: true;
}

/** A plain blow (a technique's are met as it is used, `jutsu.ts`) meeting a waiting counter. */
function waitedFor(round: Round, { attacker, target, blow, rng }: Hit): Countered {
  if (blow.followUp || blow.technique) return { round, stopped: false };
  const thrown = !blow.physical;
  return counterOn(round, {
    attacker,
    target,
    what: blow.what,
    came: blow.came ?? 'blow',
    skill: blowSkill(attacker, blow.kind, thrown),
    opens: false,
    eyeContact: false,
    rng,
  });
}

/** How a blow went, as far as the kept defence goes. */
type Went = 'slipped' | 'turned' | 'landed';

/**
 * The share of a blow's harm avoided while a defence was kept ready, or null when it is no
 * measure of it: a slip an Evade made, a light blow a swap or a spin never meets (a blow a counter
 * met first never comes here). A slip is all of it, whatever slipped it, for every kind alike, so
 * records compare; a Guard stops what it keeps out.
 */
function stoppedBy(hit: Hit, kind: DefenceKind, went: Went): number | null {
  const { attacker, target, blow } = hit;
  if ((kind === 'swap' || kind === 'spin') && blow.light) return null;
  // A slip is harm avoided while the defence was kept, whatever slipped it, but an Evade's.
  if (went === 'slipped') return target.committed === 'evade' ? null : 1;
  if (went === 'turned') return 1;
  const guarding = kind === 'guard' && guardMeets(blow) && !blow.breaks;
  return guarding ? 1 - guardLets(attacker, target, blow) : 0;
}

/** Notes, as a blow is decided, how the defence its target keeps ready fared (`noteFared`). */
function faring(hit: Hit, { ready, countered }: { ready: readonly Card[]; countered: boolean }) {
  const [kept] = ready;
  const kind = kept && !countered ? defenceKind(kept) : null;
  return (round: Round, went: Went): Round => {
    const stopped = kind ? stoppedBy(hit, kind, went) : null;
    const target = fighterIn(round, hit.target.id);
    return stopped === null || !kind || !target
      ? round
      : noteFared(round, target, { kind, stopped });
  };
}

/** Lands a blow on the target, letting their clones, ready defence and kit react. */
export function react(start: Round, struck: Hit): Round {
  const riposted = riposteFirst(start, struck);
  if (riposted.stopped) return riposted.round;
  // A counter waiting for this kind of attack meets it first (`counter.ts`).
  const answered = waitedFor(riposted.round, struck);
  if (answered.stopped) return answered.round;
  // The target as the counter left them: one read wrong is open (`exposed`), its counter spent.
  const met = { ...struck, target: fighterIn(answered.round, struck.target.id) ?? struck.target };
  const { what, area, raw, breaks } = met.blow;
  const incoming = {
    ...met,
    what,
    area: area === true,
    raw,
    breaks: breaks === true,
    physical: met.blow.physical,
  };
  const decoyed = throughClones(answered.round, incoming);
  if (decoyed.absorbed) return decoyed.round;
  // A hit that tore through a clone lands with what it has left.
  const kept = decoyed.carried ?? 1;
  const hit = { ...met, blow: { ...met.blow, raw: raw * kept } };
  const { attacker, target, blow } = hit;
  // An attack through the blind spot meets no ready defence (`blindSpot.ts`).
  const blind = throughBlindSpot(decoyed.round, hit);
  // Caught waiting on a counter read wrong, they have no defence up (`counter.ts`).
  const open = blind || exposed(target);
  const ready = open ? [] : readyDefences(target, decoyed.round);
  // A defence that comes into play gives itself away to everyone facing its owner.
  const band = distanceBetween(decoyed.round, attacker.id, target.id);
  const seen = blind ? foundBlindSpot(decoyed.round, attacker, target) : decoyed.round;
  const round = noteDefence(seen, target.id, band, shown(ready, blow, band));
  // How the kept defence fared is noted as it is decided (`fared`), unless a counter met it first.
  const fared = faring(hit, { ready, countered: answered.round !== riposted.round });
  const has: Ready = (k) => ready.some((c) => c.kind === k);
  const evasion = exposed(target) ? { slipped: null, tried: false } : evade(round, hit, has);
  if (evasion.slipped) return fared(evasion.slipped, 'slipped');
  const swap = blow.light ? { round, escaped: false } : throughSwap(round, ready, hit);
  // A mate's wall that took it is no credit to the target's own defence (`noteFared`).
  if (swap.escaped) return 'sheltered' in swap ? swap.round : fared(swap.round, 'turned');
  const { guarded, smashed, lets } = guardOn(hit, has('guard'));
  const caught = fared(swap.round, 'landed');
  const landing = Math.max(1, Math.round(kitted(caught, attacker, target, blow) * lets));
  // An automatic shield rises last, over whatever the ready defence did (`shield.ts`).
  const breaking = { what, hit: hitTypeOf(blow), breaks: blow.breaks === true };
  const shield = shieldUp(caught, { attacker, target, rng: hit.rng, ...breaking }, landing);
  if (shield.force <= 0) return shield.round;
  const { round: shielded, force } = shield;
  const damage = taken(target, force);
  const lines = [
    harmLine(
      // Told by the blow's force; the chip says what it took.
      hitLine(momentOf(shielded, attacker.id), {
        attacker,
        target,
        blow,
        damage: force,
        maxHealth: target.maxHealth,
        guarded,
        smashed,
        dodgeTried: evasion.tried,
      }),
      damage,
    ),
    ...kitNote(momentOf(shielded, attacker.id), target, {
      kind: blow.kind,
      hit: hitTypeOf(blow),
      breaks: blow.breaks === true,
    }),
  ];
  // A smashed guard is the line's to say (`guard-broken`); the summary reads it from there.
  const wounded = wound(shielded, { who: target.id, damage, by: attacker.id }, ...lines);
  const cut = threadsCutBy(wounded, attacker, target);
  const worn = wearShroud(cut, target.id, hitTypeOf(blow), damage);
  const landed = confuse(worn, hit);
  return landed;
}
