import type { CombatEvent } from '@/systems/combat';

/**
 * The acting order on the watch screen, as it stands at each beat: who acts in this exchange, in
 * the order the engine fixed before anyone acted (`ToldEvent.order` on the exchange's divider),
 * and how far through it the fight is. It is a fold, so a beat's order is made only from the
 * events up to that beat: someone who will fall before their turn is shown waiting until they
 * do, never left out from the start. A divider with no order (an older save, a shelved engine)
 * lists only those who have acted so far.
 */

/** Where a fighter stands in the exchange's order as a beat plays. */
export type TurnState = 'waiting' | 'now' | 'done' | 'fallen';

export interface ActingTurn {
  readonly id: string;
  readonly state: TurnState;
}

export interface ActingOrder {
  /** Who acts in this exchange, in order: as told on its divider, then anyone acting off it. */
  readonly order: readonly string[];
  /** Who has had a line of their own turn in this exchange. */
  readonly acted: readonly string[];
  /** Whose turn the latest line was told in. */
  readonly now: string | null;
  /** Who has gone down in this exchange. */
  readonly fallen: readonly string[];
}

export const NO_ORDER: ActingOrder = { order: [], acted: [], now: null, fallen: [] };

function withOnce(list: readonly string[], id: string): readonly string[] {
  return list.includes(id) ? list : [...list, id];
}

/** The acting order once this event has happened. */
export function foldOrder(was: ActingOrder, event: CombatEvent): ActingOrder {
  if (event.kind === 'fall') return { ...was, fallen: withOnce(was.fallen, event.who) };
  if (event.kind !== 'told') return was;
  if (event.divider) return { ...NO_ORDER, order: event.order ?? [] };
  const actor = event.actor;
  if (actor === undefined) return { ...was, now: null };
  return {
    ...was,
    order: withOnce(was.order, actor),
    acted: withOnce(was.acted, actor),
    now: actor,
  };
}

function stateOf(order: ActingOrder, id: string): TurnState {
  if (id === order.now) return 'now';
  if (order.acted.includes(id)) return 'done';
  return order.fallen.includes(id) ? 'fallen' : 'waiting';
}

/** Each fighter in the order, with where they stand in it. */
export function turnsOf(order: ActingOrder): ActingTurn[] {
  return order.order.map((id) => ({ id, state: stateOf(order, id) }));
}
