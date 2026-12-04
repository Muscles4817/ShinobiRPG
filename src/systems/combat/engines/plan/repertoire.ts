import { statTier, type StatGrade } from '@/systems/stats';

import type { CombatTechnique } from '../../contract';
import { shapeOf } from '../../gearContract';
import { isBodyMove, maxBreath, type BodyArt } from '../../rules/breath';
import { familiarScale, repeatWeight } from '../../rules/familiarity';
import { hasVerb, techniquePower } from '../../rules/verbs';
import { beats, seenDefence, walksInto } from './adapt';
import { cardId, playable, type Card } from './cards';
import { canTarget } from './gate';
import { breathOf, effortOf } from './effort';
import { beatsWeight, readsInTheMoment } from './judgement';
import { styleOf } from './reads';
import { opponentsOf, type Turn } from './senses';
import type { PlanFighter, Round } from './state';
import { distanceBetween } from './distance';

/**
 * A trained fighter's style: the body moves their plain strike plays from. Nobody past the
 * academy throws the same punch all fight, or the same cut; when the plan reaches for a strike,
 * a fighter with a repertoire throws the move that suits the moment: their taijutsu with bare
 * hands (or knuckles), their kenjutsu forms with a weapon in hand. How well they pick is their
 * feel for it (that art and wits together): a novice throws what hits hardest, a better feel reads the
 * defence they've seen and picks what gets past it (and holds back a blow that walks into a
 * Counter), and a fine one changes up before a foe who reads the fight has the move read. It is a
 * choice, never a roll: changing up for its own sake would only throw weaker moves. Untrained
 * bodies have no repertoire, and their strike stays a plain blow (or a plain cut).
 */

/** How many moves a repertoire holds, by grade in its art. */
export const REPERTOIRE_SIZE: Readonly<Record<StatGrade, number>> = {
  E: 2,
  D: 3,
  C: 4,
  B: 5,
  A: 6,
  S: 6,
};

/** The feel (the art with wits) that reads a seen defence into the pick… */
const READS_DEFENCES: readonly StatGrade[] = ['D', 'C', 'B', 'A', 'S'];
/** …and that changes up before a move is read. */
const CHANGES_UP: readonly StatGrade[] = ['C', 'B', 'A', 'S'];

/** A walk into a seen Counter is held back this much. */
const WALKS_INTO_WEIGHT = 0.3;
/** Below this share of their breath, a fighter saves it: only cheap moves, or a plain blow. */
const WINDED_SHARE = 1 / 3;
/** What counts as a cheap move to a winded fighter. */
const CHEAP_BREATH = 3;

/** A move a plain strike can become: a body move that strikes, with nothing set aside for it. */
export function fitsRepertoire(t: CombatTechnique): boolean {
  if (!isBodyMove(t) || hasVerb(t, 'move') || hasVerb(t, 'counter')) return false;
  return !t.oncePerFight && !t.combo && !t.afterCost && t.swarmCost === undefined;
}

/** How many moves a repertoire holds at this grade in its art. */
export function repertoireSize(skill: number): number {
  return REPERTOIRE_SIZE[statTier(skill).grade];
}

function sizeFor(f: Pick<PlanFighter, 'attributes'>, art: BodyArt): number {
  return repertoireSize(f.attributes[art]);
}

/**
 * The best repertoire for a kit: the strongest move of each kind first (a blow, a flurry, a
 * break), so it has answers to different defences, then the strongest of the rest.
 */
export function defaultRepertoire(
  f: Pick<PlanFighter, 'attributes' | 'techniques'>,
  art: BodyArt = 'taijutsu',
): string[] {
  const moves = f.techniques
    .filter((t) => fitsRepertoire(t) && t.discipline === art)
    .sort((a, b) => techniquePower(b) - techniquePower(a));
  const firsts = moves.filter(
    (t, i) => moves.findIndex((m) => styleOf(jutsu(m)) === styleOf(jutsu(t))) === i,
  );
  const ordered = [...firsts, ...moves.filter((t) => !firsts.includes(t))];
  return ordered.slice(0, sizeFor(f, art)).map((t) => t.id);
}

/**
 * The moves a fighter's strike plays from in one art: their own choice of what they know, or the
 * best (also when their choice names no move of this art).
 */
export function repertoireOf(f: PlanFighter, art: BodyArt = 'taijutsu'): CombatTechnique[] {
  const inArt = f.techniques.filter((t) => fitsRepertoire(t) && t.discipline === art);
  // A chosen style that names no move of this art keeps the best of it.
  const chosen = inArt.filter((t) => f.repertoire?.includes(t.id));
  const ids = chosen.length > 0 ? chosen.map((t) => t.id) : defaultRepertoire(f, art);
  const known = inArt.filter((t) => ids.includes(t.id));
  return known.slice(0, sizeFor(f, art));
}

export function jutsu(technique: CombatTechnique): Card {
  return { kind: 'jutsu', technique };
}

function armed(f: PlanFighter): boolean {
  const held = f.gear.held;
  return held !== undefined && shapeOf(held) !== 'knuckles';
}

/** The art a fighter strikes in as they stand: a weapon's kenjutsu, else their bare hands'. */
export function styleArt(f: PlanFighter): BodyArt {
  return armed(f) ? 'kenjutsu' : 'taijutsu';
}

/** The moves a strike plays from as this fighter stands: their forms with a weapon in hand. */
export function styleMoves(f: PlanFighter): CombatTechnique[] {
  return repertoireOf(f, styleArt(f));
}

/** What a card is weighed as on instinct: a strike that plays a style, as the best of its moves. */
export function standIn(f: PlanFighter, card: Card): Card {
  if (card.kind !== 'strike') return card;
  const [best] = styleMoves(f).sort((a, b) => techniquePower(b) - techniquePower(a));
  return best ? jutsu(best) : card;
}

function feelOf(f: PlanFighter): StatGrade {
  return statTier((f.attributes[styleArt(f)] + f.attributes.intellect) / 2).grade;
}

/** A plain blow's weight beside techniques' power, as a plan weighs it (`stepping.ts`). */
const STRIKE_POWER = 8;

/**
 * How fitting a card is now: how hard it hits (as plans rank their attacks: the worth guess
 * instinct uses overrates a daze), past a seen defence or into one, for a feel that reads them.
 */
function fitness(round: Round, self: PlanFighter, foe: PlanFighter, card: Card): number {
  const power = card.kind === 'jutsu' ? techniquePower(card.technique) : STRIKE_POWER;
  const reads = READS_DEFENCES.includes(feelOf(self));
  const seen = reads
    ? seenDefence(round.reads, foe, distanceBetween(round, self.id, foe.id))
    : undefined;
  const lean = !seen
    ? 1
    : beats(card, seen)
      ? beatsWeight(self)
      : walksInto(card, seen)
        ? WALKS_INTO_WEIGHT
        : 1;
  return power * lean;
}

/**
 * How fresh a card is: against a foe who reads the fight, a move thrown turns running, or leaned
 * on all fight, weighs less, so the style changes up before it is read (`rules/familiarity.ts`:
 * only such a foe reads a move more easily for seeing it again). Against anyone else the best
 * move is as good the fifth time as the first.
 */
function freshness(self: PlanFighter, foe: PlanFighter, card: Card): number {
  if (!CHANGES_UP.includes(feelOf(self)) || !readsInTheMoment(foe)) return 1;
  const id = card.kind === 'jutsu' ? card.technique.id : undefined;
  const running = self.streak?.card === cardId(card) ? self.streak.turns : 0;
  const leaned = id === undefined ? 1 : familiarScale(self.uses?.[id] ?? 0);
  return repeatWeight(running) / leaned;
}

/** How well a card would serve a strike now: its fitness, and how fresh it is against this foe. */
export function strikeScore(round: Round, self: PlanFighter, foe: PlanFighter, card: Card): number {
  return fitness(round, self, foe, card) * freshness(self, foe, card);
}

/**
 * What a planned strike becomes: the move that suits the moment best, or the plain strike when
 * they have none to hand. Winded, they save their breath for a cheap move or a plain blow.
 */
export function styled(round: Round, turn: Turn, card: Card): Card {
  const { actor } = turn;
  if (card.kind !== 'strike') return card;
  const foe = turn.target ?? opponentsOf(round.fighters, actor)[0];
  const winded = breathOf(actor) < maxBreath(actor.attributes) * WINDED_SHARE;
  const moves = styleMoves(actor)
    .filter((t) => !winded || effortOf(actor, t).amount <= CHEAP_BREATH)
    .map(jutsu)
    // Only a move the gate lets at this foe (`gate.ts`).
    .filter(
      (c) => foe !== undefined && canTarget(round, actor, c, foe) === null && playable(actor, c),
    );
  if (!foe || moves.length === 0) return card;
  const score = (c: Card) => strikeScore(round, actor, foe, c);
  const best = moves.reduce((a, b) => (score(b) > score(a) ? b : a));
  return score(best) >= score(card) ? best : card;
}
