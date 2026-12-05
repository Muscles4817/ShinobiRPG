import type { CombatTechnique } from '../../contract';
import { alive } from '../../rules/body';
import { maxBreath } from '../../rules/breath';
import { chainLength, chainProblem, defaultChains } from '../../rules/chains';
import { harmPower, hasVerb } from '../../rules/verbs';
import { playable, type Card } from './cards';
import { canTarget } from './gate';
import { breakLine, type ChainBreak } from './chainVoice';
import { breathOf, effortOf } from './effort';
import { useJutsu } from './jutsu';
import { jutsu, strikeScore, styleArt } from './repertoire';
import { opponentsOf, type Turn } from './senses';
import { fighterIn, say, type PlanFighter, type Round } from './state';
import { turnGoesOn } from './turnGoesOn';
import { momentOf } from './voice';

/**
 * Chains in a fight (`rules/chains.ts`): when a strike plays, a chain whose opener suits the
 * moment better than any one move is thrown instead, and its links follow in the same turn,
 * each only while the last landed on its target (it hurt, dazed or pinned them) without the
 * thrower being hurt in answer (a Counter breaks a chain), and only where the fight now stands
 * lets it reach. A chain spends breath link by link, so it is thrown only with breath for all of
 * it to spare.
 */

/** What a link that may not land is worth beside the opener, when weighing a chain. */
const FOLLOW_SHARE = 0.6;
/** A chain is thrown only with this share of breath to spare beyond its cost. */
const SPARE_SHARE = 1 / 4;

/** What a strike opens: its first move (or the plain strike), and any links to follow. */
export interface Opened {
  readonly card: Card;
  readonly follow: readonly CombatTechnique[];
}

/** The chains a fighter keeps ready that still hold: built by them, or from their moves. */
export function chainsOf(f: PlanFighter): CombatTechnique[][] {
  const art = styleArt(f);
  const byId = new Map(f.techniques.map((t) => [t.id, t]));
  const built = f.chains ?? defaultChains(f.techniques, f.attributes, f);
  return built
    .map((ids) => ids.flatMap((id) => byId.get(id) ?? []))
    .filter(
      (links) => links[0]?.discipline === art && chainProblem(links, f.attributes, f) === null,
    )
    .map((links) => links.slice(0, chainLength(f.attributes[art])));
}

interface ReadyChain {
  readonly opener: CombatTechnique;
  readonly rest: readonly CombatTechnique[];
}

function breathFor(f: PlanFighter, links: readonly CombatTechnique[]): number {
  return links.reduce((sum, t) => sum + effortOf(f, t).amount, 0);
}

/**
 * A planned strike, opened: the chain that suits the moment best when it beats the one move the
 * style picked (`single`), else that move alone.
 */
export function opened(round: Round, turn: Turn, planned: Card, single: Card): Opened {
  const alone = { card: single, follow: [] };
  const { actor } = turn;
  const foe = turn.target ?? opponentsOf(round.fighters, actor)[0];
  if (planned.kind !== 'strike' || !foe) return alone;
  const spare = breathOf(actor) - maxBreath(actor.attributes) * SPARE_SHARE;
  const ready = chainsOf(actor).flatMap(([opener, ...rest]) => {
    const card = opener && jutsu(opener);
    const fits = card && canTarget(round, actor, card, foe) === null && playable(actor, card);
    return fits && breathFor(actor, [opener, ...rest]) <= spare ? [{ opener, rest }] : [];
  });
  const worth = (c: ReadyChain) =>
    strikeScore(round, actor, foe, jutsu(c.opener)) +
    FOLLOW_SHARE * c.rest.reduce((sum, t) => sum + harmPower(t), 0);
  const best = ready.sort((a, b) => worth(b) - worth(a))[0];
  if (!best || worth(best) <= strikeScore(round, actor, foe, single)) return alone;
  return { card: jutsu(best.opener), follow: best.rest };
}

/** Whether a link landed: it hurt, dazed or pinned its target. */
function landed(before: Round, after: Round, targetId: string): boolean {
  const [was, is] = [fighterIn(before, targetId), fighterIn(after, targetId)];
  if (!was || !is) return false;
  const pinned = (is.pinned ?? 0) > (was.pinned ?? 0);
  return is.health < was.health || is.stunned > was.stunned || pinned;
}

/** The fight around one link: as the last met it, and as it stands now. */
interface Link {
  readonly prev: Round;
  readonly now: Round;
  readonly actor: PlanFighter;
  readonly target: PlanFighter;
}

/** Why the next link can't follow, or null when it can. */
function breakOf({ prev, now, actor, target }: Link, link: CombatTechnique): ChainBreak | null {
  const self = fighterIn(prev, actor.id);
  if (self && actor.health < self.health) return 'countered';
  if (!landed(prev, now, target.id)) return 'missed';
  // The gate, as for any card (`gate.ts`); a link that carries its thrower in may follow from
  // out of reach (`reachesAfter`).
  const barred = canTarget(now, actor, jutsu(link), target);
  const carried = barred === 'out-of-reach' && hasVerb(link, 'move');
  if (barred && !carried) return barred === 'out-of-reach' ? 'out-of-reach' : 'barred';
  return playable(actor, jutsu(link)) ? null : 'winded';
}

/**
 * The rest of a chain, after its opener was thrown (`before` is the fight as the opener met it):
 * each link while the last landed and this one can reach and be paid for.
 */
export function followThrough(
  before: Round,
  after: Round,
  turn: Turn,
  follow: Opened['follow'],
): Round {
  let [prev, now] = [before, after];
  const targetId = turn.target?.id;
  for (const link of follow) {
    const actor = fighterIn(now, turn.actor.id);
    const target = targetId === undefined ? undefined : fighterIn(now, targetId);
    if (!actor || !target || !turnGoesOn(now, actor.id) || !alive(target)) return now;
    const why = breakOf({ prev, now, actor, target }, link);
    if (why) return say(now, breakLine(momentOf(now, actor.id), { actor, target }, why));
    [prev, now] = [now, useJutsu(now, { actor, target, rng: turn.rng, linked: true }, link)];
  }
  return now;
}
