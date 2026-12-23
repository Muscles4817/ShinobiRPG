import { cardId } from './cards';
import type { Chosen } from './slots';
import type { CombatState } from '../../contract';
import { bandOf } from './distance';
import { asRound } from './intent';
import { traceTurn } from './slotTrace';
import { decode, type CardId, type PlanFighter, type PlanState, type Round } from './state';
import {
  sourceOf,
  type Announcement,
  type Decision,
  type DefenceReason,
  type HoldOffReason,
  rounded,
  type Reason,
  type Why,
} from './whyShape';
import { killersFacing } from './survival';

/**
 * The decision log, kept as a fight is fought (`whyShape.ts`): only in a fight whose setup asks
 * for it (`CombatSetup.trace`), so an ordinary fight carries nothing extra. Writing it touches no
 * Rng and changes nothing anyone does: benches and tests read it back (`decisionsOf`).
 */

/** What the log calls a turn spent pulling a teammate free of a hold (`struggle.ts`). */
export const PULLED_FREE = 'pull-free';

/**
 * Fighters with the plans their announcements made, and the killers each faced as it settled on
 * its move (`newKiller` in `survival.ts`).
 */
function withPlans(state: PlanState, announcements: Readonly<Record<string, Announcement>>) {
  const moment = {
    fighters: state.fighters,
    range: state.range,
    ...(state.distances ? { distances: state.distances } : {}),
    intents: {},
    number: state.round,
  };
  return state.fighters.map((f) => {
    const told = announcements[f.id];
    if (!told) return f;
    const faced = killersFacing(f, moment);
    const planned = told.planned ? { planned: told.planned } : {};
    const { facedKillers: _was, ...rest } = f;
    return { ...rest, ...planned, ...(faced.length > 0 ? { facedKillers: faced } : {}) };
  });
}

interface Noted extends Omit<Announcement, 'reasons' | 'planned'> {
  readonly targetId?: string;
  readonly reasons: readonly Reason[];
}

function line(at: Pick<Decision, 'round' | 'phase' | 'fighterId'>, noted: Noted): Decision {
  return { ...at, source: sourceOf(noted.why), ...noted };
}

/** What a pick came to before the log reads it: its rule, its card and what the rule wrote. */
interface Picked {
  readonly why: Why;
  readonly card: CardId;
  readonly reasons?: readonly Reason[] | undefined;
}

/** Whether a plan picked it: by its own rule, or (a thinker) by the rule beneath the planner. */
function byThePlan(pick: Picked): boolean {
  const rule = pick.reasons?.find((r) => r.k === 'rule');
  return sourceOf(rule?.why ?? pick.why) === 'plan';
}

/**
 * The plan's slots as they stood when a plan picked, read from the very round it picked in
 * (`slotTrace.ts`), with a slot passed over to keep chakra for a finisher said apart.
 */
function walked(self: PlanFighter, round: Round, pick: Picked): Reason[] {
  const rule = pick.reasons?.find((r) => r.k === 'rule');
  // Kept even empty (nothing slotted here): a plan's pick always says what its slots did.
  const slots = traceTurn(self, round, rule?.card ?? pick.card);
  const saving = slots.flatMap((s): Reason[] => {
    if (s.verdict !== 'saving' || !s.kept) return [];
    const { finisher, reserve } = s.kept;
    return [{ k: 'saving', card: s.card, chakra: rounded(self.chakra), finisher, reserve }];
  });
  return [{ k: 'slots', band: bandOf(round, self), slots }, ...saving];
}

/** What a pick weighed: the plan's slots, then what its rule wrote; else the rule alone. */
function reasonsFor(self: PlanFighter | undefined, round: Round, pick: Picked): readonly Reason[] {
  const slots = self && byThePlan(pick) ? walked(self, round, pick) : [];
  const all = [...slots, ...(pick.reasons ?? [])];
  return all.length > 0 ? all : [{ k: 'rule', why: pick.why, card: pick.card }];
}

/** The objective a fighter held as they chose, for the log. */
function objectiveOf(fighters: readonly PlanFighter[], id: string): Pick<Decision, 'objective'> {
  const objective = fighters.find((f) => f.id === id)?.objective?.id;
  return objective ? { objective } : {};
}

/** A turn's choice, noted on the round when the fight is traced. */
export function decided(
  round: Round,
  actor: PlanFighter,
  chosen: Chosen | typeof PULLED_FREE,
): Round {
  if (!round.decisions) return round;
  const noted: Noted =
    chosen === PULLED_FREE
      ? { card: PULLED_FREE, why: 'aid', reasons: [{ k: 'rule', why: 'aid' }] }
      : {
          card: cardId(chosen.card),
          why: chosen.why,
          ...(chosen.target ? { targetId: chosen.target.id } : {}),
          ...(chosen.odds ? { odds: chosen.odds } : {}),
          reasons: reasonsFor(actor, round, { ...chosen, card: cardId(chosen.card) }),
        };
  const turn = {
    ...line({ round: round.number, phase: 'turn', fighterId: actor.id }, noted),
    ...objectiveOf(round.fighters, actor.id),
  };
  return { ...round, decisions: [...round.decisions, turn] };
}

/** The foes' announcements for the next exchange: their intents, and, traced, why. */
export function announced(
  state: PlanState,
  announcements: Readonly<Record<string, Announcement>>,
): PlanState {
  const intents = Object.fromEntries(
    Object.entries(announcements).map(([id, { card }]) => [id, card]),
  );
  const targets = Object.fromEntries(
    Object.entries(announcements).flatMap(([id, { target }]) => (target ? [[id, target]] : [])),
  );
  // Whom each goes for is this announcement's alone: last exchange's are let go.
  const { targets: _last, ...rest } = state;
  const told = {
    ...rest,
    intents,
    ...(Object.keys(targets).length > 0 ? { targets } : {}),
    fighters: withPlans(state, announcements),
  };
  if (!state.decisions) return told;
  const round = asRound(state);
  const lines = Object.entries(announcements).map(
    ([fighterId, { planned: _plan, target: _target, ...noted }]) => {
      const self = state.fighters.find((f) => f.id === fighterId);
      const reasons = reasonsFor(self, round, noted);
      return {
        ...line({ round: state.round, phase: 'announce', fighterId }, { ...noted, reasons }),
        ...objectiveOf(state.fighters, fighterId),
      };
    },
  );
  return { ...told, decisions: [...state.decisions, ...lines] };
}

/** A fighter's defence or hold-off at one distance changed between rounds (`rethink.ts`), and why. */
export interface Rethought {
  readonly fighterId: string;
  readonly to: CardId | null;
  readonly reason: DefenceReason | HoldOffReason;
}

/** The defences rethought between rounds, noted when the fight is traced. */
export function rethoughtLog(state: PlanState, changes: readonly Rethought[]): PlanState {
  if (!state.decisions || changes.length === 0) return state;
  const lines = changes.map(({ fighterId, to, reason }): Decision => ({
    round: state.round,
    phase: 'between',
    fighterId,
    source: 'between',
    why: reason.k === 'holdOff' ? 'rethink-hold' : 'rethink',
    card: to ?? 'none',
    reasons: [reason],
    ...objectiveOf(state.fighters, fighterId),
  }));
  return { ...state, decisions: [...state.decisions, ...lines] };
}

/** Everything a traced fight has decided so far, oldest first; nothing for an untraced one. */
export function decisionsOf(state: CombatState): readonly Decision[] {
  return decode(state).decisions ?? [];
}
