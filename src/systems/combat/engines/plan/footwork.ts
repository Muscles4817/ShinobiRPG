import type { Discipline, Element } from '@/systems/techniques';

import type { CombatTechnique, RangeBand } from '../../contract';
import { chakraCost, spinCost } from '../../rules/body';
import { matchup, type Matchup } from '../../rules/elements';
import { reactionLine } from '../../rules/narration';
import { RANGE_LABEL } from '../../rules/range';
import { hasVerb, isHarmful, isPinned, spins, substitutable } from '../../rules/verbs';
import type { Card } from './cards';
import { pairsMoved } from './groundPlay';
import { movesFor } from './pairMoves';
import { readyDefences } from './readiness';
import { swapLine } from './sceneVoice';
import { wallLine } from './wallVoice';
import type { Approach } from '../../rules/tags';
import { fighterIn, patch, paying, say, type PlanFighter, type Round } from './state';
import { momentOf } from './voice';
import type { Moment } from './fresh';
import { tell, type Cast } from '../../rules/telling';
import { claimed, withClaims, type Claimed } from './claims';
import { bandOf } from './distance';
import { noteFared } from './reads';

/**
 * Move and substitute in a planned fight. A move is footwork no one contests: its user is
 * simply at the distance it takes them to. A substitution is a defence card: slotted, it
 * reacts on its own, swapping its owner out of the first physical or ninjutsu hit in a round
 * that would land (after a Dodge has had its chance), as long as they have the chakra for it.
 * Once a round, not once an exchange: one foe strikes about once an exchange, so more would
 * make its owner untouchable for as long as their chakra lasts. A substitution with an element
 * is a wall (Water Wall): against an attack its element overpowers it swallows the hit and still
 * stands, ready again; against one that overpowers it, it breaks and the hit comes through.
 * A spin (Palm Rotation, `spins`) turns aside every hit it meets, paid in chakra each time, and
 * is never spent: only its owner's chakra, and illusions, get past it.
 */

/** Between rounds, every substitution is ready again, and every wall shelters afresh. */
export function substitutionsReady(fighters: readonly PlanFighter[]): PlanFighter[] {
  return fighters.map(({ substituteSpent: _spent, sheltering: _sheltered, ...f }) => f);
}

type JutsuCard = Extract<Card, { kind: 'jutsu' }>;

/** Lines that say the mover moved: `pairsMoved` tells them only where a pair changed. */
const ENTRY = claimed('{a} cross{a.es} the distance in a blink.', { moved: 'a' });
const FLICKER_IN = claimed('{a} {a.is} suddenly right in close.', { moved: 'a' });
const FLICKER = claimed('{a} blink{a.s} out and reappear{a.s} at {where} range.', { moved: 'a' });
/** A body flicker to where they already stand: no move is told that wasn't made. */
const ALREADY_THERE = claimed('{a} hold{a.s} {a.poss} ground.', { stayed: 'a' });

/** A footwork line told with the cast, carrying what it claims. */
const toldWith = (template: Claimed, cast: Cast) =>
  withClaims(tell(template.text, cast), template, cast);

/**
 * A move puts its user at the distance it takes them to from the foe they go for (else the foe
 * they face); other foes keep theirs (`pairMoves.ts`).
 */
export function move(round: Round, mover: Mover, t: CombatTechnique): Round {
  const { actor, target } = mover;
  if (isPinned(actor)) return say(round, tell('{a} strain{a.s} against the hold.', { a: actor }));
  const to = mover.to ?? bandOf(round, actor);
  const where = RANGE_LABEL[to].toLowerCase();
  // An entry carries its user in to strike; a body flicker simply puts them there.
  const told = isHarmful(t)
    ? toldWith(ENTRY, { a: actor })
    : toldWith(to === 'close' ? FLICKER_IN : FLICKER, { a: actor, where });
  // An entry already there simply strikes; a flicker already there holds its ground.
  const still = isHarmful(t) ? undefined : toldWith(ALREADY_THERE, { a: actor });
  return pairsMoved(round, movesFor(round, actor, target, to), told, still);
}

/** Who moves, and the foe they go for, if any. */
interface Mover {
  readonly actor: PlanFighter;
  readonly target: PlanFighter | undefined;
  /**
   * Where the move takes them (`landsAt` in `goal.ts`: where it names, else where they make for;
   * the model sits above footwork), or null to stay where they stand.
   */
  readonly to: RangeBand | null;
}

const SPUN = '{t} spin{t.s} in place and turn{t.s} {a.poss} {what} aside.';

/** A hold met by a spin: the round after, and whether the spin turned it aside. */
export interface Spun {
  readonly round: Round;
  readonly turned: boolean;
}

/**
 * A spin ready where the fight stands turns a hold, a seal or a drain aside too (a coffin of
 * sand, a Gentle Fist's touch), paid in chakra; an illusion, or a hold it has no chakra left for,
 * gets past it. Null with no spin ready. A hold that isn't also a hit is noted against the spin as
 * it is decided (`noteFared`); a hit's is noted as it lands (`react.ts`), so it counts once.
 */
export function spunAway(round: Round, touch: Swap): Spun | null {
  const target = fighterIn(round, touch.target.id) ?? touch.target;
  const card = substitution(readyDefences(target, round));
  if (!card || !spins(card.technique)) return null;
  const noted = (r: Round, stopped: number) =>
    touch.alsoWounds ? r : noteFared(r, target, { kind: 'spin', stopped });
  const cost = spinCost(target, card.technique);
  if (!substitutable(touch.discipline) || target.chakra < cost) {
    return { round: noted(round, 0), turned: false };
  }
  const paid = { ...round, fighters: patch(round.fighters, target.id, paying(target, cost)) };
  const line = tell(SPUN, { t: target, a: touch.attacker, what: touch.what });
  const said = say(
    noted(paid, 1),
    reactionLine(line, { by: target.id, on: touch.attacker.id }, 'swapped'),
  );
  return { round: said, turned: true };
}

/** A substitution among the defences ready to react. */
export function substitution(ready: readonly Card[]): JutsuCard | undefined {
  return ready.find(
    (c): c is JutsuCard => c.kind === 'jutsu' && hasVerb(c.technique, 'substitute'),
  );
}

/** What is about to land on whom. */
export interface Swap {
  readonly target: PlanFighter;
  readonly attacker: PlanFighter;
  /** What hits, for the narration. */
  readonly what: string;
  /** The art behind it; none for a plain blow or kunai. */
  readonly discipline: Discipline | undefined;
  /** The attack's element, which an elemental wall meets. */
  readonly element?: Element;
  /** How it came (`rules/tags/approach.ts`), for the story. */
  readonly came?: Approach;
  /** A hold that comes with a hit of its own (`spunAway` leaves its noting to the hit). */
  readonly alsoWounds?: boolean;
}

/** What a substitution made of a hit: escaped it, or (a broken wall) let it through. */
export interface Swapped {
  readonly round: Round;
  readonly escaped: boolean;
}

/**
 * Swaps the target out of a hit that would land, when a substitution is ready, unspent this
 * round, affordable and the hit isn't an illusion; else null, and the hit lands. An elemental
 * wall meets the attack's element: it holds without being spent when it overpowers it, and
 * breaks, spent, letting the hit through when it is overpowered.
 */
export function substituted(round: Round, ready: readonly Card[], swap: Swap): Swapped | null {
  const { attacker } = swap;
  const target = fighterIn(round, swap.target.id) ?? swap.target;
  const card = substitution(ready);
  const spinning = card !== undefined && spins(card.technique);
  if (!card || (target.substituteSpent === true && !spinning) || !substitutable(swap.discipline)) {
    return null;
  }
  // A spin turns aside for less the finer its user's control (`spinCost`).
  const cost = spinning ? spinCost(target, card.technique) : chakraCost(target, card.technique);
  if (target.chakra < cost) return null;
  if (spinning) {
    const turned = { ...round, fighters: patch(round.fighters, target.id, paying(target, cost)) };
    const line = tell(SPUN, { t: target, a: attacker, what: swap.what });
    const spun = reactionLine(line, { by: target.id, on: attacker.id }, 'swapped');
    return { round: say(turned, spun), escaped: true };
  }
  return raised(round, { maker: target, card, cost, swap: { ...swap, target } }, (moment, wall) => {
    const walled = {
      target,
      attacker,
      what: swap.what,
      jutsu: card.technique.name,
      ...(swap.came ? { came: swap.came } : {}),
    };
    const walls = card.technique.element;
    return (
      wallLine(moment, { ...walled, wall, walls, hits: swap.element }) ?? swapLine(moment, walled)
    );
  });
}

/** A substitution raised against a hit: whose, which, what it costs them, and the hit. */
export interface Raising {
  readonly maker: PlanFighter;
  readonly card: JutsuCard;
  readonly cost: number;
  readonly swap: Swap;
  /** Anything more the maker's raising it marks on them (`walls.ts`: whom it sheltered). */
  readonly marks?: Partial<Pick<PlanFighter, 'sheltering'>>;
}

/**
 * The one rule of a raised substitution, the maker's own or a wall over a mate: it meets the
 * attack's element, holding unspent when it overpowers it and breaking, spent, letting the hit
 * through when it is overpowered; its maker pays for it, and the line says how it went.
 */
export function raised(
  round: Round,
  { maker, card, cost, swap, marks }: Raising,
  line: (moment: Moment, wall: Matchup) => string,
): Swapped {
  const wall = matchup(card.technique.element, swap.element);
  const fighters = patch(round.fighters, maker.id, {
    ...paying(maker, cost),
    ...(wall === 'strong' ? {} : { substituteSpent: true }),
    ...marks,
  });
  const paid = { ...round, fighters };
  const told = line(momentOf(paid, maker.id), wall);
  if (wall === 'weak') return { round: say(paid, told), escaped: false };
  const swapped = reactionLine(told, { by: maker.id, on: swap.attacker.id }, 'swapped');
  return { round: say(paid, swapped), escaped: true };
}
