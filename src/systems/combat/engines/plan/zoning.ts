import { toldAs } from './toldPools';
import type { RangeBand } from '../../contract';
import { payFor } from './effort';
import { alive } from '../../rules/body';
import { fighterModel } from './fighterModel';
import { RANGE_BANDS } from '../../rules/range';
import { effectsOf, isWounding } from '../../rules/verbs';
import { strongest } from './strongest';
import { holdOffReason } from '../../rules/zoning';
import { strike, volley } from './arms';
import { cardId, findCard, fitsBand, kitCards, playable, type Card } from './cards';
import { isDazed } from './daze';
import type { HoldOff } from './footing';
import { useJutsu } from './jutsu';
import { heldOffLine, heldOffWhy, pushedThroughLine, throughLine } from './sceneVoice';
import { aimWith, areaOf, isVolley, shotChance, stopped } from './holdOffShot';
import { drawnByClones } from './screening';
import { inSight, opponentsOf, type Turn } from './senses';
import { fighterIn, patch, say, type PlanFighter, type Round } from './state';
import { momentOf } from './voice';
import { distanceBetween } from './distance';
import { canTarget } from './gate';
import { causeLine } from '../../rules/causes';

/**
 * Holding a foe off in a planned fight (`rules/zoning.ts`). At mid and far range a fighter may
 * keep a kunai, a volley of shuriken or a wounding technique ready; when someone steps in on
 * them, the first who hasn't acted yet this exchange fires it, spending their turn, and that
 * contest takes the place of the step's own. If it meets them, the attack lands as any attack
 * would, and stops them only if it hurt enough, held or dazed them (`holdOffShot.ts`); a light
 * hit they take and keep coming. If they slip it, they close in. Either way the holder paid for
 * it. Clones running ahead of the one closing in may draw the shot first (`screening.ts`). A move
 * technique (a body flicker) is never held off.
 */

export const NO_HOLD_OFF: HoldOff = { close: null, mid: null, far: null };

/** What can hold someone off at a distance: kunai, shuriken, or a wounding technique that reaches. */
export function holdOffChoices(fighter: PlanFighter, band: RangeBand): Card[] {
  if (band === 'close') return [];
  return kitCards(fighter, band).filter(
    (c) =>
      c.kind === 'throw' ||
      (isVolley(c) && c.item.count > 0) ||
      (c.kind === 'jutsu' && isWounding(c.technique)),
  );
}

/** A fighter holding off with this at a distance (`null`: nothing), the others as they are. */
export function withHoldOff(fighter: PlanFighter, band: RangeBand, id: string | null): PlanFighter {
  return { ...fighter, holdOff: { ...(fighter.holdOff ?? NO_HOLD_OFF), [band]: id } };
}

/** What this fighter holds off with at this distance, if anything. */
export function holdOffAt(fighter: PlanFighter, band: RangeBand): Card | null {
  const id = fighter.holdOff?.[band] ?? null;
  const card = id === null ? null : findCard(fighter, id);
  return card && fitsBand(card, band, fighter) && holdOffChoices(fighter, band).length > 0
    ? card
    : null;
}

/**
 * A plan's default: someone who fights from range holds off with their strongest area, else
 * their strongest wounding technique there, else shuriken if they carry any, else kunai; a close
 * fighter holds off with nothing.
 */
export function defaultHoldOff(fighter: PlanFighter): HoldOff {
  if (fighterModel(fighter).lean === 'close') return NO_HOLD_OFF;
  const pick = (band: RangeBand): string | null => {
    const choices = holdOffChoices(fighter, band);
    const areas = choices.filter(
      (c) => c.kind === 'jutsu' && effectsOf(c.technique, 'area').length > 0,
    );
    const best =
      strongest(areas)[0] ?? strongest(choices)[0] ?? choices.find(isVolley) ?? choices[0];
    return best ? cardId(best) : null;
  };
  const [close = null, mid = null, far = null] = RANGE_BANDS.map(pick);
  return { close, mid, far };
}

function nameOf(card: Card): string {
  if (card.kind === 'jutsu') return card.technique.name;
  return isVolley(card) ? 'shuriken' : 'kunai';
}

/** Someone on the other side ready to hold the closer off, and what with. */
function holderFor(round: Round, closer: PlanFighter): { holder: PlanFighter; card: Card } | null {
  for (const f of opponentsOf(round.fighters, closer)) {
    const card = holdOffAt(f, distanceBetween(round, f.id, closer.id));
    const ready = alive(f) && f.stunned === 0 && !isDazed(f) && !round.acted?.includes(f.id);
    const reaches = card && canTarget(round, f, card, closer) === null;
    if (card && reaches && ready && playable(f, card) && inSight(f, closer)) {
      return { holder: f, card };
    }
  }
  return null;
}

/** A held-off step: who holds the closer off, with what. */
interface Shot {
  readonly holder: PlanFighter;
  readonly closer: PlanFighter;
  readonly card: Card;
}

/** The holder's lines from `from` on: the holder acts in the closer's turn. */
function holdersLines(round: Round, from: number, holderId: string): Round {
  return { ...round, story: toldAs(round.story, from, holderId) };
}

/** The holder's attack meeting the closer, as any attack would (a volley already paid for). */
function fire(round: Round, { holder, closer, card }: Shot, turn: Turn): Round {
  const shot = { actor: holder, target: closer, rng: turn.rng };
  if (card.kind === 'jutsu') return useJutsu(round, shot, card.technique);
  return isVolley(card) ? volley(round, shot) : strike(round, shot, true);
}

/** A handful of shuriken thrown, whether or not it finds anyone. */
function handfulSpent(round: Round, holder: PlanFighter, card: Card): Round {
  if (!isVolley(card)) return round;
  const items = holder.items.map((i) => (i.id === card.item.id ? { ...i, count: i.count - 1 } : i));
  return {
    ...round,
    fighters: round.fighters.map((f) => (f.id === holder.id ? { ...f, items } : f)),
  };
}

/** Paying for a shot the closer slipped through: chakra for a technique, a handful of shuriken. */
function spent(round: Round, holder: PlanFighter, card: Card): Round {
  if (card.kind !== 'jutsu') return handfulSpent(round, holder, card);
  return { ...round, fighters: patch(round.fighters, holder.id, payFor(holder, card.technique)) };
}

/** What a step in meets: nobody holding them off, held off, or slipped through. */
export interface HeldOff {
  readonly round: Round;
  readonly outcome: 'unopposed' | 'stopped' | 'through';
}

/** A shot at the closer: fired, it stops them; slipped, they are through. */
interface Aimed {
  readonly start: number;
  readonly marked: Round;
  readonly shot: Shot;
}

function aimed(round: Round, { start, marked, shot }: Aimed, turn: Turn): HeldOff {
  const { holder, closer, card } = shot;
  const between = distanceBetween(round, holder.id, closer.id);
  if (!turn.rng.chance(shotChance(holder, closer, { card, between }))) {
    const paid = spent(round, holder, card);
    return {
      round: say(paid, throughLine(momentOf(marked, closer.id), closer, holder)),
      outcome: 'through',
    };
  }
  const moment = momentOf(marked, holder.id);
  const why = holdOffReason(aimWith(holder, card), closer.attributes.speed, areaOf(card));
  const told = handfulSpent(
    say(round, heldOffWhy(moment, { holder, closer, what: nameOf(card), why })),
    holder,
    card,
  );
  const fired = fire(told, { holder: fighterIn(told, holder.id) ?? holder, closer, card }, turn);
  const kept = stopped(told, fired, { holderId: holder.id, closerId: closer.id });
  const now = fighterIn(fired, closer.id) ?? closer;
  // A closer the shot put down has had their fall told: nothing more is said of them.
  const end = !alive(now)
    ? fired
    : kept
      ? say(fired, causeLine(heldOffLine(moment, holder, now), 'held-off', closer.id))
      : say(fired, pushedThroughLine(momentOf(fired, closer.id), now, holder));
  return { round: holdersLines(end, start, holder.id), outcome: kept ? 'stopped' : 'through' };
}

/** A step in on someone who may hold the closer off. */
export function holdOff(round: Round, turn: Turn): HeldOff {
  const closer = fighterIn(round, turn.actor.id) ?? turn.actor;
  const found = holderFor(round, closer);
  if (!found) return { round, outcome: 'unopposed' };
  const { holder, card } = found;
  // Holding someone off is the holder's turn this exchange.
  const marked = { ...round, acted: [...(round.acted ?? []), holder.id] };
  const screened = drawnByClones(spent(marked, holder, card), {
    holder,
    closer,
    card,
    rng: turn.rng,
  });
  if (screened) return { round: screened, outcome: 'through' };
  const shot = { holder, closer, card };
  return aimed(marked, { start: round.story.length, marked, shot }, turn);
}
