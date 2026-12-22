import { hasPerk } from '../../../../rules/body';
import { cardId } from '../../cards';
import { defaultLoadout, defaultReadiness } from '../../defaults';
import type { PlanFighter, PlanState } from '../../state';

/**
 * The fight as a thinking fighter could know it (`docs/design/combat-ai-plan.md` Part 2,
 * principle 2; Part 8, "Who knows what"). The look ahead plays the real engine, so it must be
 * handed only what the thinker could know: its own side as it is (a side shares its plans), and
 * each opponent holding only the cards the thinker has seen them use (`PlanState.seen`), or all of
 * them with insight, which reads every card a foe holds. An opponent never brings their real plan
 * or ready defences into the look: they play the default plan the cards known of them make, as
 * anyone would guess a fighter they've only begun to read. What a foe announces stays, since the
 * announcement is told to everyone it faces (`intent.ts`).
 */

/**
 * The techniques a foe's effects in play run on, though never seen played: a trap set, clones
 * standing, an empower, a meditation, a second stage waiting to close on someone. The engine looks
 * each up in their kit, so cutting it would break the effect in the look.
 */
function running(state: PlanState, foe: PlanFighter): Set<string> {
  const closing = state.fighters.map((f) => (f.closing?.by === foe.id ? f.closing : undefined));
  const effects = [foe.trap, foe.clones, foe.empowered, foe.meditating, ...closing];
  return new Set(effects.flatMap((e) => (e ? [e.techniqueId] : [])));
}

/**
 * An opponent cut down to what the thinker knows of their kit: what it has seen them play, the
 * card they announced, and what their effects in play run on.
 */
function knownOf(state: PlanState, foe: PlanFighter): PlanFighter {
  const announced = state.intents[foe.id];
  const known = new Set([...(state.seen[foe.id] ?? []), ...(announced ? [announced] : [])]);
  const inPlay = running(state, foe);
  return {
    ...foe,
    techniques: foe.techniques.filter(
      (t) => inPlay.has(t.id) || known.has(cardId({ kind: 'jutsu', technique: t })),
    ),
    items: foe.items.filter((i) => known.has(cardId({ kind: 'item', item: i }))),
  };
}

/** An opponent playing what the thinker would guess of them, from their known kit. */
function guessed(foe: PlanFighter, among: readonly PlanFighter[]): PlanFighter {
  // Their own choices of distance and hold-off go too: only the default's are guessed.
  const { keepAt: _keepAt, holdOff: _holdOff, ...rest } = foe;
  return { ...rest, loadout: defaultLoadout(foe, among), ...defaultReadiness(foe) };
}

/** The fight with every opponent of `selfId` as that fighter could know them. */
export function asKnownTo(state: PlanState, selfId: string): PlanState {
  const self = state.fighters.find((f) => f.id === selfId);
  if (!self) return state;
  const insight = hasPerk(self, 'insight');
  const opposed = (f: PlanFighter) => f.side !== self.side;
  const cut = state.fighters.map((f) => (opposed(f) && !insight ? knownOf(state, f) : f));
  const fighters = cut.map((f) => (opposed(f) ? guessed(f, cut) : f));
  return { ...state, fighters };
}
