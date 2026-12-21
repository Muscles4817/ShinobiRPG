import { clamp } from '@/core';
import { statTier, STAT_GRADES } from '@/systems/stats';

import type { CombatTechnique, RangeBand } from '../../contract';
import { alive } from '../../rules/body';
import { causeLine } from '../../rules/causes';
import { tagsOf } from '../../rules/tags';
import { tell } from '../../rules/telling';
import { isPinned } from '../../rules/verbs';
import { rushStrike } from './arms';
import { isDazed } from './daze';
import { distanceBetween } from './distance';
import { effortOf } from './effort';
import { inSight, opponentsOf, type Turn } from './senses';
import { fighterIn, patch, paying, say, type PlanFighter, type Round } from './state';

/**
 * Close quarters (owner's decisions in `docs/design/combat-ai-plan.md`, Part 13b):
 *
 * - **Rushing in**, adopted for every fight. A taijutsu fighter's step that reaches close carries a blow as they arrive,
 *   lighter than a set strike and met by the ready defence as any blow is. Getting in is no
 *   longer a turn handed to the foe; getting in on someone faster still is the hard case, since
 *   their turn comes first.
 * - **Hand signs up close**. A technique that needs hand signs (read from its art and rank: the
 *   body arts need none) is a contest when an able foe stands close and can see its caster: the
 *   caster's speed and chakra control against the crowder's speed and taijutsu, harder the more
 *   signs it takes. Lost, the seals come apart, the turn is gone and half the chakra with it. A
 *   dazed or held foe crowds no one.
 */

/** A fighter is a taijutsu fighter from this grade in it, or where it is their best art. */
const RUSHER_FROM = 'C';
/** How much each sign adds to the chance the seals come apart, between equals. */
const PER_SIGN = 0.15;
/** How much each point of rating between them moves it. */
const PER_POINT = 0.02;
const CROWDED_MIN = 0.05;
const CROWDED_MAX = 0.9;
/**
 * How much warier each time a crowder broke their seals makes a caster of a cast at least as
 * likely to come apart: that share of the chance it holds is reckoned lost too.
 */
const ONCE_BITTEN = 0.3;
/** However often a crowder broke them, a caster reckons the chance at most this much higher. */
const BITTEN_MARGIN = 0.2;

const ARTS = ['taijutsu', 'ninjutsu', 'genjutsu', 'kenjutsu', 'fuuinjutsu'] as const;

/**
 * Hand signs a technique takes: none for one its tags say is done without them (the body arts,
 * anything worked by touch or the eyes, a summoning written signless), more the higher its rank.
 * Whether it is a summoning, a shroud or an attack doesn't enter into it.
 */
export function signsOf(t: CombatTechnique): number {
  if (!tagsOf(t).execution.handSigns) return 0;
  const rank = STAT_GRADES.indexOf(t.rank ?? 'E');
  return rank <= 1 ? 1 : rank <= 3 ? 2 : 3;
}

function isRusher(f: PlanFighter): boolean {
  const a = f.attributes;
  const best = Math.max(...ARTS.map((art) => a[art]));
  const grade = STAT_GRADES.indexOf(statTier(a.taijutsu).grade);
  return grade >= STAT_GRADES.indexOf(RUSHER_FROM) || a.taijutsu >= best;
}

/** Who rushes in, and who can be crowded out of their hand signs (everyone), on each fighter. */
export function withCloseQuarters(fighters: readonly PlanFighter[]): PlanFighter[] {
  return fighters.map((f) => ({
    ...f,
    ...(isRusher(f) ? { rushes: true as const } : {}),
    crowdable: true as const,
  }));
}

/** After a step: a rusher who made it in close on their foe strikes as they arrive. */
export function rushedIn(before: Round, after: Round, turn: Turn): Round {
  const { actor, target } = turn;
  if (!actor.rushes || !target) return after;
  const was = distanceBetween(before, actor.id, target.id);
  const now = distanceBetween(after, actor.id, target.id);
  const foe = fighterIn(after, target.id);
  const self = fighterIn(after, actor.id);
  if (was === 'close' || now !== 'close' || !foe || !self || !alive(foe) || !alive(self))
    return after;
  // A trap that dazed or held them as they landed leaves no blow to throw.
  if (isDazed(self) || isPinned(self)) return after;
  return rushStrike(say(after, tell('{a} strike{a.s} as {a.they} land{a.ps}.', { a: self })), {
    ...turn,
    actor: self,
    target: foe,
  });
}

/** Whether a foe could strike at someone up close: up, steady, free, not going still, seeing them. */
export function canCrowd(foe: PlanFighter, caster: PlanFighter): boolean {
  return alive(foe) && !isDazed(foe) && !isPinned(foe) && !foe.meditating && inSight(foe, caster);
}

/** The foe crowding a caster up close: able to (`canCrowd`) and close; the quickest. */
export function crowder(round: Round, caster: PlanFighter): PlanFighter | undefined {
  const close = opponentsOf(round.fighters, caster).filter(
    (f) => canCrowd(f, caster) && distanceBetween(round, f.id, caster.id) === 'close',
  );
  return close.sort((a, b) => crowding(b) - crowding(a))[0];
}

const crowding = (f: PlanFighter) => f.attributes.speed + f.attributes.taijutsu / 2;
const sealing = (f: PlanFighter) => f.attributes.speed + f.attributes.chakraControl / 2;

/** The chance the seals come apart. */
export function crowdedChance(caster: PlanFighter, foe: PlanFighter, signs: number): number {
  const gap = crowding(foe) - sealing(caster);
  return clamp(signs * PER_SIGN + gap * PER_POINT, CROWDED_MIN, CROWDED_MAX);
}

/**
 * The chance a caster reckons their seals come apart: the real chance, warier of a crowder who
 * has broken them before at a chance no greater than this one (`crowdedOut`), by at most
 * `BITTEN_MARGIN` however often.
 */
export function feltCrowding(caster: PlanFighter, foe: PlanFighter, signs: number): number {
  const risk = crowdedChance(caster, foe, signs);
  const bitten = caster.crowdedOut?.[foe.id];
  if (!bitten || risk < bitten.at) return risk;
  const warier = (1 - risk) * ONCE_BITTEN * bitten.times;
  return Math.min(1, risk + Math.min(BITTEN_MARGIN, warier));
}

type Chance = (caster: PlanFighter, foe: PlanFighter, signs: number) => number;

/** The share of a technique cast past this foe at a distance, by a chance of losing the seals. */
function sealedShare(
  {
    caster,
    foe,
    t,
    band,
  }: { caster: PlanFighter; foe: PlanFighter; t: CombatTechnique; band: RangeBand },
  chance: Chance,
): number {
  const signs = band === 'close' && caster.crowdable ? signsOf(t) : 0;
  return signs === 0 || !canCrowd(foe, caster) ? 1 : 1 - chance(caster, foe, signs);
}

/**
 * The share of a technique that gets cast with this foe up close: all of it unless an able foe
 * could break its seals, else what is left after the chance they come apart (`survival.ts`
 * weighs a race by it).
 */
export function castShare(caster: PlanFighter, foe: PlanFighter, t: CombatTechnique): number {
  return sealedShare({ caster, foe, t, band: 'close' }, crowdedChance);
}

/**
 * The same share as the caster reckons it, at a distance, warier of a crowder who broke their
 * seals before (`feltCrowding`): what a mind that reads the fight counts a cast worth (`worth.ts`).
 */
export function crowdShare(
  caster: PlanFighter,
  foe: PlanFighter,
  t: CombatTechnique,
  band: RangeBand,
): number {
  return sealedShare({ caster, foe, t, band }, feltCrowding);
}

/** A caster's memory of crowders, with one more break by this one at this chance. */
function bittenBy(
  actor: PlanFighter,
  foeId: string,
  risk: number,
): NonNullable<PlanFighter['crowdedOut']> {
  const was = actor.crowdedOut?.[foeId];
  const now = { at: Math.min(was?.at ?? risk, risk), times: (was?.times ?? 0) + 1 };
  return { ...actor.crowdedOut, [foeId]: now };
}

const CAME_APART = '{b} {b.is} on {a} before the seals are done, and {a.poss} {what} comes apart.';

/**
 * Before a technique is cast: whether the seals come apart, and the round if they did (the turn
 * spent, half its chakra lost). Null when it goes ahead.
 */
export function sealsBroken(round: Round, turn: Turn, t: CombatTechnique): Round | null {
  const { actor, rng } = turn;
  const signs = signsOf(t);
  if (!actor.crowdable || signs === 0) return null;
  const foe = crowder(round, actor);
  if (!foe || !rng.chance(crowdedChance(actor, foe, signs))) return null;
  const { pool, amount } = effortOf(actor, t);
  const spent = pool === 'chakra' ? paying(actor, amount / 2) : {};
  const fighters = patch(round.fighters, actor.id, {
    ...spent,
    crowdedOut: bittenBy(actor, foe.id, crowdedChance(actor, foe, signs)),
  });
  const line = tell(CAME_APART, { a: actor, b: foe, what: t.name });
  return say({ ...round, fighters }, causeLine(line, 'crowded', actor.id));
}
