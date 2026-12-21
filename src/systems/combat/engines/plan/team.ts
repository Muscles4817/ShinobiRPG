import { shellOf } from './puppets';
import type { RangeBand } from '../../contract';
import { alive } from '../../rules/body';
import { canAttackFrom, hasTrait } from '../../rules/kit';
import { homeOfFighter } from './fighterModel';
import { inReach, RANGE_BANDS } from '../../rules/range';
import { reachIn } from '../../rules/reach';
import { coverChance } from '../../rules/team';
import { isHindering, isWounding } from '../../rules/verbs';
import type { CombatStance } from '../../teamContract';
import { findCard, isOffence, needsAim, type Card } from './cards';
import { centred } from './spread';
import { withoutLoneCombos } from './combo';
import { defaultLoadout, defaultReadiness } from './defaults';
import { setsOthersUp } from './roles';
import { canTarget } from './gate';
import type { Turn } from './senses';
import { isDazed } from './daze';
import { say, type Loadout, type PlanFighter, type Round, type Slot } from './state';
import { tell } from '../../rules/telling';

/**
 * Teammates in a planned fight. Each fights by a stance: their own cards (the default plan for
 * their kit) shaped by it, played in priority order like the player's.
 *  - press: closes in when their kit can fight up close, attacks aim at the team mark;
 *  - cover: keeps a guard ready, goes for whoever threatens the back row, and may step in
 *    front of a single attack aimed at the one they cover (`intercept`);
 *  - support: dazes, seals and confusion first (on foes not already held), to set up the rest;
 *  - hold: keeps to where their kit fights best and spares chakra: emergencies, else blows.
 */

/** How much likelier a mount is to take what is aimed at the one riding it. */
const MOUNT_COVER = 0.3;

/** A teammate with no stance given: an illusionist supports, anyone else presses. */
function kitStance(f: PlanFighter): CombatStance {
  return hasTrait(f, 'illusionist') ? { kind: 'support' } : { kind: 'press' };
}

/** A teammate fights on the player's side but isn't the player. */
export function isTeammate(f: PlanFighter): boolean {
  return f.side === 'player' && !f.isPlayer;
}

function stanceOf(f: PlanFighter): CombatStance {
  return f.stance ?? kitStance(f);
}

type Shaper = (f: PlanFighter, slots: readonly Slot[]) => Slot[];

function cardOf(f: PlanFighter, slot: Slot): Card | null {
  return findCard(f, slot.card);
}

function aimed(f: PlanFighter, slots: readonly Slot[], target: Slot['target']): Slot[] {
  return slots.map((s) => {
    const card = cardOf(f, s);
    // A splash or an area is aimed too: at the patch it lands on (`spread.ts`).
    const aims = card && (needsAim(card) || (card.kind === 'jutsu' && centred(card.technique)));
    return aims ? { ...s, ...(target ? { target } : {}) } : s;
  });
}

/** A slot that plays only on a condition about the fighter (heal when hurt, sense the hidden). */
function conditional(s: Slot): boolean {
  return s.when === 'low-health' || s.when === 'foe-hidden';
}

function hinders(f: PlanFighter, s: Slot): boolean {
  const card = cardOf(f, s);
  return card?.kind === 'jutsu' && isHindering(card.technique) && !isWounding(card.technique);
}

/** Conditional slots first, then hindering ones (whenever they can), then the rest. */
const supportFirst: Shaper = (f, slots) => {
  const rank = (s: Slot) => (conditional(s) ? 0 : hinders(f, s) ? 1 : 2);
  const freed = slots.map((s) => (hinders(f, s) ? { card: s.card } : s));
  return [...freed].sort((a, b) => rank(a) - rank(b));
};

/** Goes for whoever threatens the back row; the guard is their ready defence (`withStances`). */
const guarded: Shaper = (f, slots) => aimed(f, slots, 'threat');

/** Only the emergencies: otherwise plain blows, so chakra is kept for when it's needed. */
const sparing: Shaper = (_f, slots) => slots.filter(conditional);

const pressing: Shaper = (f, slots) => aimed(f, slots, 'marked');

function shaperFor(stance: CombatStance): Shaper {
  switch (stance.kind) {
    case 'press':
      return pressing;
    case 'cover':
      return guarded;
    case 'support':
      return supportFirst;
    case 'hold':
    case 'fall-back':
      return sparing;
  }
}

/**
 * Where a stance wants to fight: pressing closes in when the kit can strike up close and their
 * wounding jutsu (if any) still reach there; a caster whose jutsu don't stays at their distance.
 */
function homeFor(f: PlanFighter, stance: CombatStance): RangeBand {
  if (stance.kind === 'fall-back') return 'far';
  if (stance.kind !== 'press' || !canAttackFrom(f, 'close')) return homeOfFighter(f);
  const wounding = f.techniques.filter(isWounding);
  const reachClose = wounding.some((t) => inReach(reachIn(f, t), 'close'));
  return wounding.length === 0 || reachClose ? 'close' : homeOfFighter(f);
}

/** A teammate's cards for their stance. */
export function stanceLoadout(
  f: PlanFighter,
  stance: CombatStance,
  fighters: readonly PlanFighter[],
): Loadout {
  const base = defaultLoadout(withoutLoneCombos(f, fighters), fighters, {
    home: homeFor(f, stance),
    support: stance.kind === 'support' || setsOthersUp(f, fighters),
  });
  const shape = shaperFor(stance);
  const [close, mid, far] = RANGE_BANDS.map((band) => shape(f, base[band]));
  return { close: close ?? [], mid: mid ?? [], far: far ?? [] };
}

/**
 * What a stance keeps ready: a cover keeps a Guard up at every distance, one falling back a
 * Dodge as they make for far off, a teammate pressing in makes for close range, and anyone else
 * keeps the default plan's defences.
 */
export function stanceReadiness(
  f: PlanFighter,
  stance: CombatStance,
): Pick<PlanFighter, 'reactions' | 'keepAt' | 'holdOff'> {
  const base = defaultReadiness(f, { home: homeFor(f, stance) });
  if (stance.kind === 'fall-back') return { ...base, reactions: DODGE_READY };
  return stance.kind === 'cover' ? { ...base, reactions: GUARD_READY } : base;
}

const GUARD_READY = { close: 'guard', mid: 'guard', far: 'guard' } as const;
const DODGE_READY = { close: 'dodge', mid: 'dodge', far: 'dodge' } as const;

/** A fighter takes up a stance: its cards and its readiness. */
export function takeStance(
  f: PlanFighter,
  stance: CombatStance,
  fighters: readonly PlanFighter[],
): PlanFighter {
  const { keepAt: _was, ...rest } = f;
  return {
    ...rest,
    stance,
    loadout: stanceLoadout(f, stance, fighters),
    ...stanceReadiness(f, stance),
  };
}

/**
 * Every teammate takes up their stance (from the setup, else their kit), its cards and
 * readiness; so do foes given one as a team (`foeTeam.ts`).
 */
export function withStances(fighters: readonly PlanFighter[]): PlanFighter[] {
  return fighters.map((f) =>
    !isTeammate(f) && f.stance === undefined ? f : takeStance(f, stanceOf(f), fighters),
  );
}

/** A teammate's stance in a word or two, for the fight screen. */
export function stanceStatus(f: PlanFighter, fighters: readonly PlanFighter[]): string[] {
  if (!alive(f) || (!isTeammate(f) && f.stance === undefined)) return [];
  const stance = stanceOf(f);
  switch (stance.kind) {
    case 'press':
      return ['Pressing the attack'];
    case 'support':
      return ['Supporting from behind'];
    case 'hold':
      return ['Holding back'];
    case 'fall-back':
      return ['Falling back'];
    case 'cover': {
      const ward = fighters.find((w) => w.id === stance.covers);
      return [ward?.isPlayer ? 'Covering you' : `Covering ${ward?.name ?? 'a teammate'}`];
    }
  }
}

/** A standing teammate covering this fighter who could get in front of this card (`gate.ts`). */
function coverFor(
  round: Round,
  { actor, target }: { actor: PlanFighter; target: PlanFighter },
  card: Card,
): PlanFighter | undefined {
  return round.fighters.find(
    (f) =>
      f.id !== target.id &&
      f.side === target.side &&
      alive(f) &&
      !isDazed(f) &&
      f.stance?.kind === 'cover' &&
      f.stance.covers === target.id &&
      canTarget(round, actor, card, f) === null,
  );
}

/** Who a single attack ends up aimed at, once a cover has had the chance to step in. */
export interface Aim {
  readonly round: Round;
  readonly target: PlanFighter | undefined;
}

/**
 * A single attack (not an area technique) aimed at a covered fighter: their cover may step in
 * front of it and take it instead, with their own defences.
 */
export function intercept(round: Round, turn: Turn, card: Card): Aim {
  const { actor, target, rng } = turn;
  if (!target || !isOffence(card) || !needsAim(card)) return { round, target };
  // A puppeteer inside a shell is reached only through it, but an illusion goes past the wood.
  const shell = shellOf(round, target);
  const illusion = card.kind === 'jutsu' && card.technique.discipline === 'genjutsu';
  if (shell && !illusion) return { round, target: shell };
  const cover = coverFor(round, { actor, target }, card);
  // A rider stands on their mount: it is in the way of what comes at them far more often.
  const carries = cover?.mount === true && cover.summoner === target.id;
  const chance = cover ? coverChance(cover, actor) + (carries ? MOUNT_COVER : 0) : 0;
  if (!cover || !rng.chance(chance)) return { round, target };
  const line = tell('{a} step{a.s} in front of {t}.', { a: cover, t: target });
  return { round: say(round, line), target: cover };
}
