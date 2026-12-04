import type { RangeBand } from '../../contract';
import { effectsOf, hasVerb, isWounding, spins } from '../../rules/verbs';
import { cardId, isDefenceCard, type Card } from './cards';
import { witnessAct, witnessDefence } from './mind/observe';
import { bandOf } from './distance';
import { readyDefences } from './readiness';
import type { AttackStyle, DefenceKind, PlanFighter, Read, Reads, Round } from './state';

/**
 * Fighters read each other as a fight goes on. Every defence that reacts gives itself away at
 * that distance, and every attack is noted by its style: a hand-to-hand blow, a flurry, a
 * guard-breaker, a sure technique, an illusion, or any other jutsu. Reads are public: whoever
 * faces a fighter knows what has been seen of them (`adapt.ts` puts it to use).
 */

const EMPTY: Read = { defences: {}, attacks: {} };

function isPhysical(card: Extract<Card, { kind: 'jutsu' }>): boolean {
  const art = card.technique.discipline;
  return art === 'taijutsu' || art === 'kenjutsu';
}

function jutsuStyle(card: Extract<Card, { kind: 'jutsu' }>): AttackStyle {
  const t = card.technique;
  if (t.discipline === 'genjutsu') return 'illusion';
  if (hasVerb(t, 'break')) return 'break';
  if (effectsOf(t, 'damage').some((e) => (e.hits ?? 1) > 1)) return 'flurry';
  if (t.accuracy === 'sure') return 'sure';
  return isPhysical(card) ? 'blow' : 'jutsu';
}

/** How an attack reads to the one it's aimed at, or null for what isn't an attack. */
export function styleOf(card: Card): AttackStyle | null {
  if (isDefenceCard(card)) return null;
  switch (card.kind) {
    case 'strike':
    case 'throw':
      return 'blow';
    case 'jutsu':
      return isWounding(card.technique) ? jutsuStyle(card) : null;
    case 'item':
      // An explosive tag reads as a jutsu's blast; shuriken as thrown steel, like a kunai.
      if (card.item.effect === 'blast') return 'jutsu';
      return card.item.effect === 'volley' ? 'blow' : null;
    case 'step':
    case 'gather':
    case 'search':
    case 'dispel':
      return null;
  }
}

/** The kind of defence a ready card is, or null for what isn't one. */
export function defenceKind(card: Card): DefenceKind | null {
  switch (card.kind) {
    case 'guard':
    case 'dodge':
    case 'counter':
      return card.kind;
    case 'jutsu':
      // A ready jutsu is a substitution; one that spins is met as a spin.
      return spins(card.technique) ? 'spin' : 'swap';
    case 'strike':
    case 'throw':
    case 'item':
    case 'step':
    case 'evade':
    case 'brace':
    case 'gather':
    case 'search':
    case 'dispel':
      return null;
  }
}

/** What has been seen of a fighter so far. */
export function readOf(reads: Reads | undefined, id: string): Read {
  return reads?.[id] ?? EMPTY;
}

function withRead(round: Round, id: string, read: Read): Round {
  return { ...round, reads: { ...round.reads, [id]: read } };
}

/** Notes an attack the actor threw this exchange. */
export function noteAttack(round: Round, actorId: string, card: Card): Round {
  const style = styleOf(card);
  const seen = witnessAct(round, actorId, { card, id: cardId(card), style });
  if (!style) return seen;
  const read = readOf(seen.reads, actorId);
  const attacks = { ...read.attacks, [style]: (read.attacks[style] ?? 0) + 1 };
  return withRead(seen, actorId, { ...read, attacks });
}

/** Notes the defence a fighter was seen to use at a distance. */
export function noteDefence(
  round: Round,
  id: string,
  band: RangeBand,
  kind: DefenceKind | null,
): Round {
  if (!kind) return round;
  const seen = witnessDefence(round, id, { band, defence: kind });
  const read = readOf(seen.reads, id);
  if (read.defences[band] === kind) return seen;
  return withRead(seen, id, { ...read, defences: { ...read.defences, [band]: kind } });
}

/**
 * Notes how the defence a fighter keeps ready met one attack: the share of its harm it stopped
 * (0 to 1). Kept by the distance whose defence reacted (`readyDefences` reads the one kept at
 * `bandOf`), and written where the outcome is decided (`react.ts`, `jutsu.ts`, `footwork.ts`), so
 * a rethink between rounds can keep what has worked (`rethink.ts`).
 */
export function noteFared(
  round: Round,
  target: PlanFighter,
  { kind, stopped }: { readonly kind: DefenceKind; readonly stopped: number },
): Round {
  const band = bandOf(round, target);
  const read = readOf(round.reads, target.id);
  const atBand = read.fared?.[band] ?? {};
  const was = atBand[kind] ?? { met: 0, stopped: 0 };
  const now = { met: was.met + 1, stopped: was.stopped + stopped };
  const fared = { ...read.fared, [band]: { ...atBand, [kind]: now } };
  return withRead(round, target.id, { ...read, fared });
}

/**
 * An attack slipped while a defence was kept ready: all its harm avoided while that defence was
 * kept (a Dodge's slips and the stance anyone has alike, for every kind, so the records compare),
 * unless an Evade, a commitment of its own, took the turn; never against a swap or a spin for a
 * light blow they don't meet.
 */
export function slipNoted(round: Round, target: PlanFighter, light = false): Round {
  const [kept] = readyDefences(target, round);
  const kind = kept ? defenceKind(kept) : null;
  if (!kind || target.committed === 'evade') return round;
  if (light && (kind === 'swap' || kind === 'spin')) return round;
  return noteFared(round, target, { kind, stopped: 1 });
}

/** A ready Dodge seen to slip a technique: the defence given away, and the slip on its record. */
export function dodgedHere(round: Round, foe: PlanFighter, band: RangeBand): Round {
  return slipNoted(noteDefence(round, foe.id, band, 'dodge'), foe);
}
