import type { CombatOption, RangeBand } from '../../contract';
import { RANGE_BANDS, RANGE_LABEL } from '../../rules/range';
import {
  meansMissing,
  cardId,
  cardsFor,
  findCard,
  isOffence,
  isReaction,
  ITEM_PREFIX,
  slotLimit,
  type Card,
} from './cards';
import { editReadiness, readinessOptions } from './readinessTable';
import { cardDetail, cardEffort, cardLabel } from './wording';
import {
  patch,
  playerOf,
  SLOT_CONDITIONS,
  TARGET_RULES,
  type CardId,
  type PlanFighter,
  type PlanState,
  type Slot,
  type SlotCondition,
  type TargetRule,
} from './state';
import { offeredConditions } from './conditions';

/**
 * The card table between rounds: for each distance, its defence and where you fight
 * (`readinessTable.ts`), every action you could slot (tap to put it in or take it out) and,
 * for the cards slotted, their order and how each plays: when (a condition from
 * `priority.ts`) and at whom. Every edit is an option the fight screen shows.
 */

const SLOT_PREFIX = 'slot:';
const RAISE_PREFIX = 'raise:';
const LOWER_PREFIX = 'lower:';
const WHEN_PREFIX = 'when:';
const AIM_PREFIX = 'aim:';
const ALWAYS = 'always';

const WHEN_LABEL: Readonly<Record<SlotCondition | typeof ALWAYS, string>> = {
  always: 'Whenever it can',
  'foe-dazed': 'Foe dazed or sealed',
  'foe-readying': 'Foe readying a jutsu',
  'low-health': 'Below a third of my health',
  'low-chakra': 'My chakra is low',
  'foe-hidden': 'A foe is hidden',
  'foe-held': 'A foe is held',
  'foe-open': 'A foe is open (dazed or held)',
  'foe-closing': 'A foe is closing in',
  'foe-attacking': 'A foe is about to attack',
  'self-hidden': 'I am hidden',
  'bodies-out': 'My clones or summons are out',
  'ally-held': 'A teammate is held',
  'first-exchange': 'The round’s first exchange',
  'low-breath': 'My breath is low',
};

/**
 * The target rules offered at the table; the mark is set between rounds (`orders.ts`). The
 * back row and the mark are a team's business: fighting alone, only the first two are offered.
 */
const AIM_LABEL: Readonly<Record<TargetRule, string>> = {
  weakest: 'Weakest foe',
  strongest: 'Strongest foe',
  nearest: 'Nearest foe',
  open: 'A foe who is open',
  threat: 'Back-row threat',
  marked: 'The team mark',
};

/** Why a card can't go in a slot: you can't use it, slots full, or a tool you have none of. */
function slotBlocker(player: PlanFighter, card: Card, full: boolean): string | null {
  const blocked = meansMissing(player, card);
  if (blocked) return blocked;
  if (full) return 'Slots full. Take a card out first.';
  return card.kind === 'item' && card.item.count <= 0 ? `No ${card.item.name} left.` : null;
}

function entryId(band: RangeBand, id: CardId): string {
  return `${SLOT_PREFIX}${band}:${id}`;
}

function rankOf(player: PlanFighter, band: RangeBand, id: CardId): number {
  return player.loadout[band].findIndex((s) => s.card === id);
}

/** Setting choices for one slotted card: move up or down, when it plays, whom it aims at. */
const SOLO_AIMS: readonly TargetRule[] = ['weakest', 'strongest', 'nearest', 'open'];

/** Where a slot sits: its distance, its place in the order, and whether a team fights too. */
interface SlotAt {
  readonly band: RangeBand;
  readonly rank: number;
  readonly team: boolean;
  /** How many slots the distance holds, so the last offers no Move down. */
  readonly count: number;
  /** The conditions worth offering in this kit (`conditions.ts`). */
  readonly offered: readonly SlotCondition[];
}

function adjustments(at: SlotAt, slot: Slot, card: Card | null): CombatOption[] {
  const { band, rank, team, offered, count } = at;
  const adjusts = entryId(band, slot.card);
  const base = { detail: '', kind: 'plan', group: RANGE_LABEL[band], adjusts } as const;
  const raise: CombatOption[] =
    rank > 0
      ? [{ ...base, id: `${RAISE_PREFIX}${band}:${slot.card}`, label: 'Move up', setting: 'Order' }]
      : [];
  const lower: CombatOption[] =
    rank < count - 1
      ? [
          {
            ...base,
            id: `${LOWER_PREFIX}${band}:${slot.card}`,
            label: 'Move down',
            setting: 'Down',
          },
        ]
      : [];
  const timed = card === null || !isReaction(card);
  // A condition already chosen stays on the list, offered or not.
  const kept = slot.when && !offered.includes(slot.when) ? [slot.when] : [];
  const conditions: readonly (SlotCondition | typeof ALWAYS)[] = [ALWAYS, ...offered, ...kept];
  const when = (timed ? conditions : []).map((c): CombatOption => ({
    ...base,
    id: `${WHEN_PREFIX}${band}:${c}:${slot.card}`,
    label: WHEN_LABEL[c],
    setting: 'When',
    selected: (slot.when ?? ALWAYS) === c,
  }));
  const aimed = card !== null && isOffence(card);
  const rules = team ? TARGET_RULES : SOLO_AIMS;
  const aim = (aimed ? rules : []).map((rule): CombatOption => ({
    ...base,
    id: `${AIM_PREFIX}${band}:${rule}:${slot.card}`,
    label: AIM_LABEL[rule],
    setting: 'Target',
    selected: (slot.target ?? 'weakest') === rule,
  }));
  return [...raise, ...lower, ...when, ...aim];
}

/**
 * Tools remembered from an earlier fight that aren't in the pouch now: still slotted (they
 * play again once restocked), and shown so they can be taken out.
 */
function emptyPouchOptions(player: PlanFighter, band: RangeBand): CombatOption[] {
  return player.loadout[band]
    .filter((s) => s.card.startsWith(ITEM_PREFIX) && !findCard(player, s.card))
    .map((s) => ({
      id: entryId(band, s.card),
      label: 'Empty pouch',
      detail: 'None left. Restock to use',
      kind: 'plan',
      group: RANGE_LABEL[band],
      selected: true,
      rank: rankOf(player, band, s.card),
    }));
}

function slotOptions(player: PlanFighter, band: RangeBand, team: boolean): CombatOption[] {
  const full = player.loadout[band].length >= slotLimit(player);
  const cards = cardsFor(player, band).map((card): CombatOption => {
    const id = cardId(card);
    const rank = rankOf(player, band, id);
    const blocker = rank >= 0 ? meansMissing(player, card) : slotBlocker(player, card, full);
    const effort = cardEffort(card, player);
    return {
      id: entryId(band, id),
      label: cardLabel(card, player),
      detail: cardDetail(card, player),
      ...(effort ? { effort } : {}),
      kind: 'plan',
      group: RANGE_LABEL[band],
      selected: rank >= 0,
      ...(rank >= 0 ? { rank } : {}),
      ...(card.kind === 'jutsu'
        ? { discipline: card.technique.discipline, techniqueId: card.technique.id }
        : {}),
      ...(blocker ? { disabledReason: blocker } : {}),
    };
  });
  const offered = offeredConditions(SLOT_CONDITIONS, { self: player, team });
  const settings = player.loadout[band].flatMap((slot, rank) =>
    adjustments(
      { band, rank, team, offered, count: player.loadout[band].length },
      slot,
      findCard(player, slot.card),
    ),
  );
  return [
    ...readinessOptions(player, band),
    ...cards,
    ...emptyPouchOptions(player, band),
    ...settings,
  ];
}

/** Every option at the card table, distance by distance; `team` when allies fight too. */
export function tableOptions(player: PlanFighter, team = true): CombatOption[] {
  return RANGE_BANDS.flatMap((band) => slotOptions(player, band, team));
}

/** An edit to the plan, read back from one of our own option ids. */
interface Edit {
  readonly kind: 'slot' | 'raise' | 'lower' | 'when' | 'aim';
  readonly band: RangeBand;
  /** The condition or target rule an edit sets. */
  readonly value: string;
  readonly card: CardId;
}

const PREFIXES = [
  { prefix: SLOT_PREFIX, kind: 'slot', valued: false },
  { prefix: RAISE_PREFIX, kind: 'raise', valued: false },
  { prefix: LOWER_PREFIX, kind: 'lower', valued: false },
  { prefix: WHEN_PREFIX, kind: 'when', valued: true },
  { prefix: AIM_PREFIX, kind: 'aim', valued: true },
] as const;

function parse(optionId: string): Edit | null {
  const found = PREFIXES.find((p) => optionId.startsWith(p.prefix));
  if (!found) return null;
  const parts = optionId.slice(found.prefix.length).split(':');
  const fields = found.valued ? 2 : 1;
  // The id came from our own options, so the band is one of RANGE_BANDS.
  const band = parts[0] as RangeBand;
  const value = found.valued ? (parts[1] ?? '') : '';
  return { kind: found.kind, band, value, card: parts.slice(fields).join(':') };
}

function toggled(slots: readonly Slot[], card: CardId): Slot[] {
  return slots.some((s) => s.card === card)
    ? slots.filter((s) => s.card !== card)
    : [...slots, { card }];
}

function raised(slots: readonly Slot[], card: CardId): Slot[] {
  const at = slots.findIndex((s) => s.card === card);
  const [before, moving] = [slots[at - 1], slots[at]];
  if (at <= 0 || !before || !moving) return [...slots];
  return [...slots.slice(0, at - 1), moving, before, ...slots.slice(at + 1)];
}

function lowered(slots: readonly Slot[], card: CardId): Slot[] {
  const at = slots.findIndex((s) => s.card === card);
  const below = slots[at + 1];
  return at < 0 || !below ? [...slots] : raised(slots, below.card);
}

function set(slot: Slot, edit: Edit): Slot {
  // "Always" is no condition, and aiming at the weakest is the default.
  const when = edit.kind === 'when' ? SLOT_CONDITIONS.find((c) => c === edit.value) : slot.when;
  const target = edit.kind === 'aim' ? TARGET_RULES.find((r) => r === edit.value) : slot.target;
  return {
    card: slot.card,
    ...(when ? { when } : {}),
    ...(target && target !== 'weakest' ? { target } : {}),
  };
}

function edited(slots: readonly Slot[], edit: Edit): Slot[] {
  switch (edit.kind) {
    case 'slot':
      return toggled(slots, edit.card);
    case 'raise':
      return raised(slots, edit.card);
    case 'lower':
      return lowered(slots, edit.card);
    case 'when':
    case 'aim':
      return slots.map((s) => (s.card === edit.card ? set(s, edit) : s));
  }
}

/** Applies a card-table option to a fighter's plan, or null when it isn't one. */
export function editLoadout(
  state: PlanState,
  fighter: PlanFighter,
  optionId: string,
): PlanState | null {
  const ready = editReadiness(state, fighter, optionId);
  if (ready) return ready;
  const edit = parse(optionId);
  if (!edit) return null;
  const loadout = { ...fighter.loadout, [edit.band]: edited(fighter.loadout[edit.band], edit) };
  return { ...state, fighters: patch(state.fighters, fighter.id, { loadout }) };
}

/** Applies a card-table option to the player's plan, or null when it isn't one. */
export function editPlan(state: PlanState, optionId: string): PlanState | null {
  return editLoadout(state, playerOf(state), optionId);
}
