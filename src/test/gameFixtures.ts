import {
  combatScene,
  contextForPack,
  createNewGame,
  defaultDraft,
  dispatch,
  openDay,
  reviseDraft,
  sceneOnScreen,
  type CreationDraft,
  type GameAction,
  type GameContext,
  type GameState,
} from '@/game';
import { afterAction } from '@/game/happenings';
import { createDuelEngine } from '@/systems/combat';
import { markRewarded } from '@/systems/collections';
import type { Companion } from '@/systems/companions';
import { createStats } from '@/systems/stats';
import { GRADE_XP } from '@/systems/cooking';
import { maxChakra, MAX_HEALTH } from '@/systems/vitals';

/** Tests use the original pack: its ids are stable and it always ships. */
export const ctx: GameContext = contextForPack('original')!;

/** The same game with the shelved Classic style offered too, as the default. */
export const classicCtx: GameContext = { ...ctx, engines: [createDuelEngine(), ...ctx.engines] };

/**
 * A clanless sensor from a civilian family, a steady taijutsu student in the middle of the
 * class. Overrides go through `reviseDraft`, so a changed standing or quick pick refills the file.
 */
export function draft(
  overrides: Partial<CreationDraft> = {},
  context: GameContext = ctx,
): CreationDraft {
  const named = { name: 'Kaito', talentIds: ['sensor'], quirkIds: [], ...overrides };
  return reviseDraft(defaultDraft(context), named, context);
}

/** A game straight out of character creation, before teams are read out. */
export function freshGame(context: GameContext = ctx): GameState {
  return createNewGame({ draft: draft({}, context), seed: 1234 }, context);
}

/**
 * Reads out the teams, takes the first sensei offered, the chakra paper test they hand you and
 * their own test (the first choice each round, and yes, show me everything), answers your
 * rival when they come to find you, and clears the result cards. The rival never needles you
 * (a provocation holds play up until answered); tests of provocations set the day themselves.
 */
export function formTeam(
  state: GameState,
  context: GameContext = ctx,
  senseiOption = 0,
): GameState {
  const assigned = act(state, { type: 'assignTeam' }, context);
  const senseiId = assigned.people.team?.senseiOptions[senseiOption] ?? '';
  const formed = act(assigned, { type: 'chooseSensei', senseiId }, context);
  let met = act(formed, { type: 'testChakraPaper' }, context);
  while (met.mentor.opening) met = act(met, { type: 'senseiTest', optionIndex: 0 }, context);
  // Word gets round: your rival comes to find you. Answer kindly and get on with the day.
  if (met.rival?.beat) met = act(met, { type: 'answerRival', choiceIndex: 1 }, context);
  const calm = met.rival && { ...met.rival, lastProvocationDay: Number.MAX_SAFE_INTEGER };
  return { ...met, rival: calm, reports: [] };
}

/** Puts every job on the board, so tests can take any job they are trusted with. */
export function postEverything(state: GameState, context: GameContext = ctx): GameState {
  const postings = context.content.missions.all
    .filter((m) => !m.standing)
    .map((m) => ({ missionId: m.id, postedDay: state.time.day, expiresDay: 9999 }));
  return { ...state, board: { ...state.board, refreshedDay: state.time.day, postings } };
}

/**
 * Knows every recipe in the pack, never cooked, as a grade D cook: any rank C dish is in reach.
 * The field book's recipe page counts as handed over, so a test's first entry doesn't fill it.
 */
export function knowEveryRecipe(state: GameState, context: GameContext = ctx): GameState {
  const known = Object.fromEntries(context.content.recipes.all.map((r) => [r.id, 0]));
  const fieldBook = markRewarded(state.fieldBook, 'recipes');
  return { ...state, cooking: { ...state.cooking, xp: GRADE_XP.D, known }, fieldBook };
}

/**
 * A game ready to play, with its team formed, every job posted and every recipe known, at the
 * start of a day: the day's record begins from the game as set up.
 */
export function newGame(overrides: Partial<GameState> = {}, context: GameContext = ctx): GameState {
  const posted = postEverything(formTeam(freshGame(context), context), context);
  const ready: GameState = { ...knowEveryRecipe(posted, context), ...overrides };
  if (overrides.daybook) return ready;
  return { ...ready, daybook: { start: openDay(ready), ended: null } };
}

/**
 * The game as if the file hadn't been taught this technique at creation: for tests written
 * against the academy's older kit (its basics and one starter).
 */
export function forgetting(state: GameState, techniqueId: string): GameState {
  const known = state.techniques.known.filter((id) => id !== techniqueId);
  return { ...state, techniques: { ...state.techniques, known } };
}

/** Dispatches an action, failing the test if it is refused. */
export function act(state: GameState, action: GameAction, context: GameContext = ctx): GameState {
  const result = dispatch(state, action, context);
  if (!result.ok) throw new Error(`Action ${action.type} refused: ${result.error}`);
  return result.value;
}

/**
 * The answer to a road event that keeps a walk moving: the way round foes on the road (facing
 * them is an encounter to play), else the first option.
 */
export function keepClear(state: GameState, context: GameContext = ctx): GameAction {
  const id = state.mission?.roadEvent;
  const event = id ? context.content.roadEvents.get(id) : undefined;
  return { type: 'missionDecide', optionIndex: event?.kind === 'encounter' ? 1 : 0 };
}

/**
 * Walks a job's road (or a trip's): on to it past what comes before, through each stretch, past
 * stops and round whatever the road brings, until the job's business at the end of it.
 */
export function pastTheRoad(start: GameState, context: GameContext = ctx): GameState {
  let s = start;
  let onRoad = false;
  for (let i = 0; i < 30 && s.mission && !s.combat && !s.mission.encounter; i++) {
    const mapped = sceneOnScreen(s, context) === 'journey';
    if (onRoad && !mapped) return s;
    onRoad ||= mapped;
    const goes = dispatch(s, { type: 'missionContinue' }, context).ok;
    if (!mapped && !goes) return s;
    const onward: GameAction = s.mission.roadEvent
      ? keepClear(s, context)
      : goes
        ? { type: 'missionContinue' }
        : { type: 'journeyStop', stay: false };
    s = act(s, onward, context);
  }
  return s;
}

/** A character with every stat set to `value`, fully healed for those stats. */
export function withAllStats(state: GameState, value: number): GameState {
  const stats = Object.fromEntries(Object.keys(state.character.stats).map((k) => [k, value]));
  const typed = stats as GameState['character']['stats'];
  return {
    ...state,
    character: {
      ...state.character,
      stats: typed,
      vitals: { ...state.character.vitals, health: MAX_HEALTH, chakra: maxChakra(typed) },
    },
  };
}

export function veteran(state: GameState, completed = 5): GameState {
  return { ...state, standing: { ...state.standing, missionsCompleted: completed } };
}

export function lastEntry(state: GameState) {
  return state.journal.entries.at(-1);
}

/**
 * One step through a mission, whatever it asks: fights are fought out, encounters met head-on,
 * checks taken with the first approach.
 */
export function pressOn(s: GameState, context: GameContext = ctx): GameState {
  if (s.combat) return fightOut(s, context);
  if (s.mission?.encounter)
    return act(s, { type: 'encounterApproach', approach: 'head-on' }, context);
  return dispatch(s, { type: 'missionContinue' }, context).ok
    ? act(s, { type: 'missionContinue' }, context)
    : act(s, { type: 'missionChoose', approachIndex: 0 }, context);
}

/**
 * Moves the mission on into its fight: steps into the encounter there and goes in head-on, or
 * (at a plain combat stage) simply starts the fight.
 */
export function intoFight(state: GameState, context: GameContext = ctx): GameState {
  const met = act(state, { type: 'missionContinue' }, context);
  return met.mission?.encounter && !met.combat
    ? act(met, { type: 'encounterApproach', approach: 'head-on' }, context)
    : met;
}

/** Picks something sensible every turn, whatever the engine, until the fight ends. */
export function fightOut(start: GameState, context: GameContext = ctx): GameState {
  let state = start;
  for (let i = 0; i < 300 && state.combat; i++) {
    const options = combatScene(state, context)!.options.filter((o) => !o.disabledReason);
    const pick =
      options.find((o) => o.id === 'begin' || o.id === 'round') ??
      options.find((o) => o.targeted) ??
      options.find((o) => o.kind === 'end') ??
      options.find((o) => o.kind === 'move') ??
      options[0]!;
    state = act(state, { type: 'combatAct', optionId: pick.id }, context);
  }
  return state;
}

/** A stray hound at your side, fed today, a little bonded: overrides change any of it. */
export function withHound(state: GameState, overrides: Partial<Companion> = {}): GameState {
  const hound: Companion = {
    id: 'stray-hound-1',
    kindId: 'stray-hound',
    name: 'Ash',
    stats: createStats(5, { speed: 3, perception: 4 }),
    // A hound's talent: nothing at all for the arts it never learns.
    aptitude: createStats(1, { ninjutsu: -1, genjutsu: -1, kenjutsu: -1, fuuinjutsu: -1 }),
    bond: 12,
    lastGrownDay: state.time.day - 1,
    health: 60,
    lastFedDay: state.time.day,
    lastPlayDay: null,
    injury: null,
    favouriteKnown: false,
    // Grown: well past the days any hound takes to grow up.
    grownDays: 200,
    lastTrainedDay: null,
    lastCaredDay: state.time.day,
    learned: [],
    ...overrides,
  };
  return { ...state, companions: { ...state.companions, owned: { player: hound } } };
}

/** An action that changes nothing, for running what happens after one on states made by hand. */
const QUIET_ACTION: GameAction = { type: 'setDayEnd', mode: 'full' };

/** What happens after an action that took `before` to `after` (the real sequencer, in order). */
export function happenAfter(
  before: GameState,
  after: GameState,
  context: GameContext = ctx,
): GameState {
  return afterAction({ state: before, action: QUIET_ACTION, ctx: context }, after);
}
