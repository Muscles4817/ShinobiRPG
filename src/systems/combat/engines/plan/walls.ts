import type { CombatTechnique } from '../../contract';
import { alive, chakraCost } from '../../rules/body';
import { matchup } from '../../rules/elements';
import { reactionLine } from '../../rules/narration';
import { substitutable } from '../../rules/verbs';
import type { Card } from './cards';
import { groupsIn, within } from './engaged';
import { told, type Bank } from './fresh';
import type { Swap, Swapped } from './footwork';
import { readyDefences } from './readiness';
import { fighterIn, patch, paying, say, type PlanFighter, type Round } from './state';
import { momentOf } from './voice';

/**
 * Walls raised over a teammate (`docs/design/engagement-groups-plan.md`, "Walls"). A wall is a
 * substitution that stands as a barrier (`TechniqueDef.wall`); its maker keeps it ready as any
 * substitution, for their own sake as before. It also shelters their side of their group against
 * an attack from outside it, never against a foe in it (a foe already engaged is always in it): a
 * small wall one teammate a round besides its maker, a big wall all of them. It meets the attack's
 * element as the maker's own wall would (`footwork.ts`): it holds against what it overpowers, is
 * spent taking an even hit, and breaks against what overpowers it, letting the hit through.
 * Without a teammate in a group nothing changes, so one on one it is only a substitution.
 */

type WallCard = Extract<Card, { kind: 'jutsu' }> & {
  readonly technique: CombatTechnique & Required<Pick<CombatTechnique, 'wall'>>;
};

const SHELTERS: Bank = {
  id: 'wall-shelters',
  lines: [
    '{m} throw{m.s} {wall} up in front of {t}, and it takes {a.poss} {what}.',
    '{m.poss} {wall} rises between {t} and {a.poss} {what}, and takes it.',
    '{a.poss} {what} meets {m.poss} {wall}, raised in front of {t}.',
  ],
};

const BREAKS: Bank = {
  id: 'wall-shelter-breaks',
  lines: [
    '{m} throw{m.s} {wall} up in front of {t}, but {a.poss} {what} breaks straight through it.',
    '{a.poss} {what} tears through the {wall} {m} raise{m.s} before {t}.',
  ],
};

/** The wall a fighter keeps ready, if the defence they keep up is one. */
function wallReady(round: Round, maker: PlanFighter): WallCard | undefined {
  const [kept] = readyDefences(maker, round);
  return kept?.kind === 'jutsu' && kept.technique.wall ? (kept as WallCard) : undefined;
}

/** Whether a wall still has room for this teammate this round: a small one shelters one. */
function hasRoom(maker: PlanFighter, card: WallCard, teammate: string): boolean {
  if (card.technique.wall === 'big') return true;
  return maker.sheltering === undefined || maker.sheltering === teammate;
}

interface Shelter {
  readonly maker: PlanFighter;
  readonly card: WallCard;
}

/** The first teammate in the target's group with a wall up that can still shelter them. */
function shelterFor(round: Round, swap: Swap): Shelter | undefined {
  const { target, attacker } = swap;
  const groups = groupsIn(round);
  // Only an attack from outside the group: a wall never stands between engaged foes.
  if (within(groups, target.id, attacker.id) || !substitutable(swap.discipline)) return undefined;
  for (const maker of round.fighters) {
    const beside = maker.side === target.side && maker.id !== target.id;
    if (!beside || !alive(maker) || !within(groups, maker.id, target.id)) continue;
    const card = wallReady(round, maker);
    if (!card || maker.substituteSpent === true || !hasRoom(maker, card, target.id)) continue;
    if (maker.chakra >= chakraCost(maker, card.technique)) return { maker, card };
  }
  return undefined;
}

/**
 * A teammate's wall taking a hit meant for the target, or null when none stands over them: escaped
 * when it holds or is spent taking the hit, not when the attack breaks it.
 */
export function walledOff(round: Round, swap: Swap): Swapped | null {
  const target = fighterIn(round, swap.target.id) ?? swap.target;
  const shelter = shelterFor(round, { ...swap, target });
  if (!shelter) return null;
  const { maker, card } = shelter;
  const wall = matchup(card.technique.element, swap.element);
  const fighters = patch(round.fighters, maker.id, {
    ...paying(maker, chakraCost(maker, card.technique)),
    ...(wall === 'strong' ? {} : { substituteSpent: true }),
    ...(card.technique.wall === 'small' ? { sheltering: target.id } : {}),
  });
  const paid = { ...round, fighters };
  const cast = {
    m: maker,
    t: target,
    a: swap.attacker,
    what: swap.what,
    wall: card.technique.name,
  };
  const line = told(momentOf(paid, maker.id), wall === 'weak' ? BREAKS : SHELTERS, cast);
  if (wall === 'weak') return { round: say(paid, line), escaped: false };
  const sheltered = reactionLine(line, { by: maker.id, on: swap.attacker.id }, 'swapped');
  return { round: say(paid, sheltered), escaped: true };
}
