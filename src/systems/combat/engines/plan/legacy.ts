import { toldOn } from './toldPools';
import { withKit } from '../../rules/body';
import { formed, preferredRow } from '../../rules/rows';
import { upgradeTechnique } from '../../rules/verbs';
import { defaultLoadout, defaultReadiness } from './defaults';
import { setUpOf } from './setUpBody';
import type { RangeBand } from '../../contract';
import { EMPTY_LOADOUT, type CardId, type PlanFighter, type PlanState, type Slot } from './state';

/**
 * Saves made mid-fight before cards per distance existed hold a single tactic. They resume at
 * the card table with every fighter's default cards, so the fight carries on.
 */

interface LegacyFighter extends Omit<
  PlanFighter,
  'loadout' | 'traits' | 'hidden' | 'confused' | 'items'
> {
  readonly loadout?: PlanFighter['loadout'];
  readonly traits?: PlanFighter['traits'];
  readonly hidden?: boolean;
  readonly confused?: number;
  readonly items?: PlanFighter['items'];
}

interface LegacyState extends Omit<
  PlanState,
  'phase' | 'bout' | 'exchange' | 'seen' | 'intents' | 'fighters'
> {
  readonly phase: string;
  readonly bout?: number;
  readonly fighters: readonly LegacyFighter[];
}

/**
 * Fighters saved before combat kits (or fight tools) have no traits, hidden, confused or
 * items; they fight as before, with an empty pouch. Their techniques may predate effect lists.
 * Runs before `upgradeLegacy`, whose default cards read traits.
 */
export function withKits(state: PlanState): PlanState {
  // Saved state may predate kits; every field withKit fills is checked before use.
  const raw = state as unknown as { readonly fighters: readonly LegacyFighter[] };
  const fighters = raw.fighters.map((f) =>
    withKit({ ...f, techniques: f.techniques.map(upgradeTechnique) }),
  );
  return { ...state, fighters: fighters as PlanFighter[] };
}

export function upgradeLegacy(state: PlanState): PlanState {
  // Saved state may predate the current shape; check the field that marks the new one.
  const raw = state as unknown as LegacyState;
  if (raw.bout !== undefined) return state;
  const fighters = raw.fighters.map((f) => {
    const { stunned, sealed } = f;
    const body: PlanFighter = { ...withKit(f), stunned, sealed, loadout: EMPTY_LOADOUT };
    return { ...body, loadout: defaultLoadout(body), ...defaultReadiness(body) };
  });
  return {
    phase: 'loadout',
    round: raw.round,
    bout: 1,
    exchange: 0,
    fighters,
    range: raw.range,
    seen: {},
    intents: {},
    story: toldOn(raw.story, 'You rethink your plan.'),
    result: raw.result,
    canFlee: raw.canFlee,
  };
}

/**
 * Fights saved before foes announced their moves have none yet: everyone chooses on their turn
 * until the next exchange ends, when the telegraphs begin.
 */
export function withIntents(state: PlanState): PlanState {
  // Saved state may predate intents; the field is checked before use.
  const raw = state as Omit<PlanState, 'intents'> & { readonly intents?: PlanState['intents'] };
  return raw.intents ? state : { ...state, intents: {} };
}

/** A slot as fights saved before priorities held it: a bare card id. */
type LegacySlot = Slot | CardId;

function slotOf(entry: LegacySlot): Slot {
  return typeof entry === 'string' ? { card: entry } : entry;
}

/**
 * Fights saved before slots had conditions hold bare card ids per distance; each becomes a
 * slot that always plays, in the order it was slotted. Runs after `upgradeLegacy`, which
 * gives older fighters their loadouts.
 */
export function withSlots(state: PlanState): PlanState {
  // Saved state may predate slots; each entry's type is checked before use.
  const raw = state.fighters as readonly (Omit<PlanFighter, 'loadout'> & {
    readonly loadout: Readonly<Record<RangeBand, readonly LegacySlot[]>>;
  })[];
  const fighters = raw.map((f) => ({
    ...f,
    loadout: {
      close: f.loadout.close.map(slotOf),
      mid: f.loadout.mid.map(slotOf),
      far: f.loadout.far.map(slotOf),
    },
  }));
  return { ...state, fighters };
}

/**
 * Fights saved before the body as set up was kept (`setUpBody.ts`) are given it as each fighter
 * stands on load, once, so what they are (`fighterModel.ts`) holds from here on.
 */
export function withSetUps(state: PlanState): PlanState {
  // Saved state may predate `setUp`; the field is checked before use.
  const raw = state.fighters as readonly (Omit<PlanFighter, 'setUp'> & {
    readonly setUp?: PlanFighter['setUp'];
  })[];
  if (raw.every((f) => f.setUp !== undefined)) return state;
  const fighters = raw.map((f) => ({
    ...f,
    setUp: f.setUp ?? setUpOf(f),
  }));
  return { ...state, fighters };
}

/**
 * Fights saved before rows stand in the formation their kits give them, as a fight started now
 * would. Runs after `withKits`, since placement reads traits.
 */
export function withRows(state: PlanState): PlanState {
  // Saved state may predate rows; the field is checked before use.
  const raw = state.fighters as readonly (Omit<PlanFighter, 'row'> & {
    readonly row?: PlanFighter['row'];
  })[];
  if (raw.every((f) => f.row !== undefined)) return state;
  const placed = raw.map((f) => ({ ...f, row: f.row ?? preferredRow(f) }));
  return { ...state, fighters: formed(placed) };
}
