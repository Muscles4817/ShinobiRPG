import type { Rng } from '@/core';

import type { CombatResult } from '../../contract';
import { styled } from './repertoire';
import { followThrough, opened } from './chaining';
import { alive } from '../../rules/body';
import { reachLead } from '../../rules/blades';
import { searchChance } from '../../rules/conditions';
import { revealOnAttack } from '../../rules/items';
import { afterStep, afterTheCast, charge } from './steps';
import { keepHolding } from './holding';
import { lostTurn } from './lostTurn';
import { threadsRetaken } from './puppets';
import { inCover, lostToGround } from './groundPlay';
import { momentOf, SCENE_MEMORY } from './fresh';
import { cardId, isOffence, needsAim, type Card } from './cards';
import { released } from './commitment';
import { meditationEnds } from './meditation';
import { play } from './play';
import { crowdWary } from './crowding';
import { afterBlink, blinkInstead, blinksReady } from './blink';
import { chooseWhy, type Choice } from './choose';
import { cloneFollowUp } from './clones';
import { afterEmpowers } from './empower';
import { fieldAfter, lostInField } from './field';
import { byIntent, intendedCard, keepsTo } from './intent';
import { aimFitting, firstBreach, turnedBack } from './gate';
import { engagedAfter, pastFreeStrikes } from './engagement';
import { castAfter } from './cast';
import { momentIn } from './moment';
import { recovered } from './tiring';
import { tracedTurn } from './slotTrace';
import { exchangeDivider, staged } from './staging';
import { lingerAfter } from './lingering';
import { secondWinds } from './provisions';
import { plannedPlay } from './priority';
import { decided, PULLED_FREE } from './decisionLog';
import { beliefsAfter, objectivesAfter } from './mind';
import type { Chosen, Play } from './slots';
import { readsInTheMoment } from './judgement';
import { noteAttack } from './reads';
import { bestTarget } from './targeting';
import { cardAim, finisherTargets } from './finishers';
import { inSight, misfires, opponentsOf, search, startOfTurn, type Turn } from './senses';
import { intercept } from './team';
import { springTraps } from './traps';
import { aid } from './struggle';
import { clonesAfter } from './cloneUpkeep';
import { shroudsAfter } from './shrouds';
import { summonsAfter } from './summons';
import { heldOn } from './illusions';
import { misled, shadowsAfter } from './shadows';
import { uncoverWhenWorth, veilsAfter } from './veil';
import { plannedSummons } from './summonPlans';
import { swarmsAfter } from './swarm';
import { dustAfter } from './dust';
import { wearOffDaze } from './daze';
import {
  fighterIn,
  patch,
  playerOf,
  say,
  type PlanFighter,
  type PlanState,
  type Round,
} from './state';
import { tracedLine } from './sceneVoice';
import { poolsNow, toldOn } from './toldPools';
import { levelled } from './storyLevel';
import { recentTold } from '../../storyFold';
import { carriedIn } from './carriedIn';
import { closingLine } from './falls';
import { tell } from '../../rules/telling';
import { mindsAfter, stillFighting } from './sharedMind';
import { readyToAct } from './turnTaking';
import { bandOf, spacingOf } from './distance';
import { afterTurn } from './turnMemory';

/**
 * One exchange of a planned fight: everyone acts in speed order, playing a card slotted for
 * the current distance (the player by their plan's priorities, see `priority.ts`). Footwork is
 * contested by speed; defences react on their own. A foe's trap springs as a turn begins where
 * it waits, or when a step moves the fight onto it; empowers take their price as it ends.
 */

/** Initiative the side that moved first gets in exchange 1: more than any speed gap. */
const FIRST_MOVER_LEAD = 1000;
/** How the log marks each exchange of a round: in words, since story text shows no numbers. */
const EXCHANGE_NAMES = ['First', 'Second', 'Third', 'Last'] as const;

/** Foes acting on instinct pick a target at random. */
function targetFor(foes: readonly PlanFighter[], rng: Rng) {
  return foes.length === 0 ? undefined : rng.pick(foes);
}

/**
 * Foes play their telegraphed card, or follow their instincts. They size up a foe in sight;
 * when the card can't reach them past their front row, they turn on one it can reach.
 */
function instinct(round: Round, actor: PlanFighter, rng: Rng): Chosen {
  const seen = opponentsOf(round.fighters, actor).filter((f) => inSight(actor, f));
  // A mind that reads the fight picks whom to go for; a dull one goes for whoever is there.
  const there = targetFor(seen, rng);
  const intended = intendedCard(actor, round.intents, bandOf(round, actor));
  const kept = intended && keepsTo(actor, intended, round) ? intended : undefined;
  // One that thought ahead goes for whom its look chose for the card it announced (`mind/planner/`).
  const chosen = kept ? seen.find((f) => f.id === round.targets?.[actor.id]) : undefined;
  const foe = chosen ?? (readsInTheMoment(actor) ? bestTarget(actor, seen) : there);
  const choice: Choice = kept
    ? { card: kept, why: 'announced' }
    : chooseWhy(actor, momentIn(round, actor, foe), rng);
  const { card, why, odds } = choice;
  const told = { why, ...(odds ? { odds } : {}) };
  // A finisher that needs an opening goes for an open foe (`finishers.ts`).
  const aim = cardAim(card, foe, seen);
  const open = finisherTargets(card, seen);
  // Only at a target the card reaches and can work on (`fitting.ts`).
  return { card, target: aimFitting(round, { actor, card, aim, open, rng }), ...told };
}

/**
 * Whether the fight is decided: lost when the player falls (or, fought to the last, when no one
 * on their side still fights), won when no foe still fights.
 */
export function decide(fighters: readonly PlanFighter[], toTheLast = false): CombatResult | null {
  const fighting = (side: PlanFighter['side']) =>
    fighters.some((f) => f.side === side && stillFighting(fighters, f));
  const lost = toTheLast ? !fighting('player') : !alive(playerOf({ fighters }));
  if (lost) return 'defeat';
  return fighting('enemy') ? null : 'victory';
}

function remember(seen: Round['seen'], fighterId: string, id: string): Round['seen'] {
  const known = seen[fighterId] ?? [];
  return known.includes(id) ? seen : { ...seen, [fighterId]: [...known, id] };
}

/**
 * Nobody the card can be used on: rather than stand idle, look for whoever is hiding; with
 * foes in sight that it can't reach, say so (`gate.ts`).
 */
function unseen(round: Round, turn: Turn): Round {
  const foes = opponentsOf(round.fighters, turn.actor);
  if (foes.some((f) => f.hidden)) return search(round, turn);
  const there = foes.some((f) => alive(f) && inSight(turn.actor, f));
  const line = there ? '{a} can’t reach anyone from there.' : '{a} can’t find a target.';
  return say(round, tell(line, { a: turn.actor }));
}

/**
 * Attacking from smoke or a conceal gives you away, hit or miss. An illusionist stays hidden,
 * unless the one they struck at traces the illusion back (as a Search would find them); every
 * attack leaves a trail, so each one is easier to trace than the last (`EXPOSURE_STEP`). An
 * attacker felled by their own attack is traced by no one: their turn ends there (`turnGoesOn.ts`).
 */
function revealed(round: Round, { actor: before, target, rng }: Turn): Round {
  const struck = fighterIn(round, before.id);
  if (!struck?.hidden) return round;
  if (!revealOnAttack(struck).hidden) {
    return { ...round, fighters: patch(round.fighters, struck.id, { hidden: false }) };
  }
  const trail = { exposure: (struck.exposure ?? 0) + 1 };
  const actor = { ...struck, ...trail };
  const trailed = { ...round, fighters: patch(round.fighters, actor.id, trail) };
  const victim = alive(struck) && target ? fighterIn(trailed, target.id) : undefined;
  const hiding = inCover(trailed.ground, actor);
  if (!victim || !alive(victim) || !rng.chance(searchChance(victim, hiding))) return trailed;
  return say(
    { ...trailed, fighters: patch(trailed.fighters, actor.id, { hidden: false }) },
    tracedLine(momentOf(trailed, victim.id), victim, actor),
  );
}

/**
 * Plays a card, unless it's an attack with no one in sight (then they search instead) or
 * confusion or a field that blinds them sends it wide. Tools
 * never misfire and don't give a hidden fighter away; attacks and techniques that hurt do.
 */
function attempt(round: Round, turn: Turn, card: Card): Round {
  const { actor, target, rng } = turn;
  if (needsAim(card) && !target) return unseen(round, turn);
  // Nothing lands that the gate refuses, whoever chose it (`gate.ts`).
  const refused = turnedBack(round, turn, card);
  if (refused) return refused;
  if (card.kind === 'item' || !isOffence(card)) return play(round, turn, card);
  if (misfires(actor, rng)) {
    const line = tell('{a.poss} senses lie to {a.them}, and the attack goes wide.', { a: actor });
    return revealed(say(round, line), turn);
  }
  const lost = lostInField(round, actor, rng) ?? lostToGround(round, actor, rng);
  // The roll decides, never the words: a line told empty still means the attack was lost.
  if (lost !== null) return revealed(say(round, lost), turn);
  const charged = charge(round, turn, card);
  if (charged.stopped) return charged.round;
  // Told before the fire that met it, the charge is announced as the fight stood before it.
  const announced = charged.after.length > 0 ? { ...turn, announcedAmong: round.fighters } : turn;
  const played = afterTheCast(play(charged.round, announced, card), charged);
  return cloneFollowUp(revealed(played, turn), turn, card);
}

/**
 * What a fighter plays: the player and their teammates their cards in priority order, foes (and
 * anyone thinking ahead) what they announced or on instinct; but a teammate caught in a hold comes first (`struggle.ts`), whether that means
 * aiming at its caster or spending the turn pulling them free.
 */
function choosePlay(round: Round, actor: PlanFighter, rng: Rng): Chosen | { spent: Round } {
  const planned = byIntent(actor) ? instinct(round, actor, rng) : plannedPlay(actor, round);
  const helping = aid(round, { actor, rng }, planned.card);
  if (helping.kind === 'spent') return { spent: decided(helping.round, actor, PULLED_FREE) };
  const chosen: Chosen =
    helping.kind === 'strike' ? { ...planned, target: helping.at, why: 'aid' } : planned;
  // A caster who reads the fight keeps their seals clear of a crowder (`crowding.ts`).
  return crowdWary(round, actor, chosen);
}

/** The player is told when their turn played something they never slotted (`staging.ts`). */
function offPlanOf(actor: PlanFighter, play: Play): Pick<Round, 'offPlan'> {
  return actor.isPlayer && play.offPlan ? { offPlan: play.offPlan } : {};
}

/** Whether a fighter takes a turn now: the fight undecided and they ready to act (`turnTaking.ts`). */
function hasTurn(start: Round, before: PlanFighter): boolean {
  return !decide(start.fighters, start.toTheLast) && readyToAct(start, before);
}

/**
 * What a fighter plays, after a blink in place of the footwork first chosen (`blink.ts`): the
 * teleport takes no turn, so they choose again from where they now stand.
 */
function chooseAfterBlink(
  ready: Round,
  actor: PlanFighter,
  rng: Rng,
): { round: Round; actor: PlanFighter; chosen: Chosen } | { spent: Round } {
  const first = choosePlay(ready, actor, rng);
  if ('spent' in first) return first;
  const blinked = blinkInstead(ready, actor, first.card);
  if (!blinked) return { round: ready, actor, chosen: first };
  const moved = afterBlink(blinked, actor);
  const again = choosePlay(blinked, moved, rng);
  return 'spent' in again ? again : { round: blinked, actor: moved, chosen: again };
}

function turn(start: Round, actorId: string, rng: Rng): Round {
  const before = start.fighters.find((f) => f.id === actorId);
  if (!before || !hasTurn(start, before)) return start;
  // Last turn's Evade or Brace holds until now (`commitment.ts`).
  // A turn of stillness opens Sage Mode now, unless it was broken (`meditation.ts`).
  const sprung = springTraps(
    startOfTurn(
      threadsRetaken(meditationEnds(released(start, actorId), actorId), actorId),
      before,
      rng,
    ),
    actorId,
    rng,
    false,
  );
  // A channelled hold takes the turn while it holds (`holding.ts`).
  const held = keepHolding(sprung, sprung.fighters.find((f) => f.id === actorId) ?? before);
  if (held.spent) return held.round;
  // A covered eye is uncovered as the turn begins, when the fight calls for it (`veil.ts`).
  const ready = uncoverWhenWorth(held.round, actorId);
  const up = ready.fighters.find((f) => f.id === actorId) ?? before;
  if (!alive(up)) return ready;
  const lost = lostTurn(ready, up);
  if (lost) return lost;
  const picked = chooseAfterBlink(ready, up, rng);
  if ('spent' in picked) return picked.spent;
  const { chosen, actor } = picked;
  const round = decided(picked.round, actor, chosen);
  const { target } = chosen;
  // A trained fighter's strike is one of their moves, or a chain of them (`repertoire.ts`).
  const planned = { actor, target, rng };
  const { card, follow } = opened(round, planned, chosen.card, styled(round, planned, chosen.card));
  const aim = intercept(round, planned, card);
  // A maker's shadow clones look like them (`shadows.ts`).
  const aimed = { actor, target: misled(aim.round, { actor, target: aim.target, rng }, card), rng };
  // In a group, turning one's back draws free strikes first (`engagement.ts`).
  const tried = pastFreeStrikes(aim.round, aimed, card, (r, t) =>
    followThrough(r, attempt(r, t, card), t, follow),
  );
  const played = engagedAfter(afterStep(aim.round, tried, aimed, card), aimed, card);
  const noted = noteAttack(played, actor.id, card);
  const acted = [...(noted.acted ?? []), actor.id];
  const id = cardId(card);
  const turned = { before: aim.round, after: played };
  const fighters = noted.fighters.map((f) => (f.id === actor.id ? afterTurn(f, card, turned) : f));
  const seen = remember(noted.seen, actor.id, id);
  const at = aimed.target ? { aimedAt: aimed.target.id } : {};
  return { ...noted, fighters, acted, seen, played: id, ...at, ...offPlanOf(actor, chosen) };
}

/** A fighter's turn, its lines tagged for the screen (`staging.ts`). */
function stagedTurn(round: Round, id: string, rng: Rng): Round {
  return staged(round, tracedTurn(round, turn(round, id, rng), id), id);
}

/** Resolves one exchange. */
export function resolveExchange(state: PlanState, rng: Rng): PlanState {
  // Whoever moved first (the fight's opening) acts first in the first exchange.
  const ahead = state.round === 1 ? state.firstMover : undefined;
  const order = state.fighters
    .filter(alive)
    .map((f) => ({
      id: f.id,
      initiative:
        f.attributes.speed +
        rng.next() * 4 +
        (f.side === ahead ? FIRST_MOVER_LEAD : 0) +
        // A drawn blade's reach strikes first up close (`blades.ts`).
        reachLead(f, opponentsOf(state.fighters, f), bandOf(state, f)),
    }))
    .sort((a, b) => b.initiative - a.initiative);
  const start: Round = {
    number: state.round,
    opening: state.exchange === 0,
    // A teleport is ready again as each round opens (`blink.ts`).
    fighters: blinksReady(state.fighters, state.exchange === 0),
    range: state.range,
    ...(state.distances ? { distances: state.distances } : {}),
    story: [],
    recent: recentTold(state.story, SCENE_MEMORY),
    seen: state.seen,
    intents: state.intents,
    ...carriedIn(state),
  };
  const name = EXCHANGE_NAMES[state.exchange] ?? 'Another';
  const opened: Round = {
    ...start,
    story: exchangeDivider(name, start, state.exchange === 0, order),
    toldPools: poolsNow(start.fighters),
  };
  // Fallen bodies of a mind are raised before summons are reckoned (`sharedMind.ts`).
  const played = mindsAfter(order.reduce((round, { id }) => stagedTurn(round, id, rng), opened));
  const kept = plannedSummons(
    veilsAfter(
      shadowsAfter(summonsAfter(clonesAfter(shroudsAfter(afterEmpowers(played, state.round))))),
    ),
  );
  // What everyone saw this exchange is taken in as it ends; shown only (`mind/`).
  const end = objectivesAfter(
    beliefsAfter(
      secondWinds(lingerAfter(dustAfter(swarmsAfter(heldOn(kept, rng), rng)), state.round)),
    ),
  );
  const result = decide(end.fighters, state.toTheLast);
  const { field, lines: fading } = fieldAfter(end.field, state.round);
  const fighters = end.fighters.map((f) => ({
    ...wearOffDaze(f, state.round),
    sealed: Math.max(0, f.sealed - 1),
    ...recovered(f, state),
  }));
  const { field: _old, ...rest } = state;
  const closing = result ? [closingLine(end, result)] : fading;
  const after = {
    fighters,
    ...(field ? { field } : {}),
    ...(end.mark ? { mark: end.mark } : {}),
    ...(end.foeMark ? { foeMark: end.foeMark } : {}),
  };
  // Brought level first, so the closing line (or a field fading) shows the fight as it stands.
  const story = toldOn(levelled([...state.story, ...end.story], after), ...closing);
  return {
    ...rest,
    round: result ? state.round : state.round + 1,
    exchange: state.exchange + 1,
    fighters,
    range: end.range,
    ...spacingOf(end),
    ...(end.engaged ? { engaged: end.engaged } : {}),
    seen: end.seen,
    ...(end.reads ? { reads: end.reads } : {}),
    // Trimmed only as an act begins, so a stretch watched is never cut short (`cast.ts`).
    story,
    cast: castAfter(state.cast, [...start.fighters, ...played.fighters]),
    result,
    ...(field ? { field } : {}),
    ...(end.slotTrace ? { slotTrace: end.slotTrace } : {}),
    ...(end.decisions ? { decisions: [...(state.decisions ?? []), ...end.decisions] } : {}),
    ...firstBreach(state, end),
  };
}
