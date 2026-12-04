import type { RangeBand } from '../../contract';
import type { HeldPlan, Objective } from './mind/shape';
import type { TraceReason } from './traceShape';

/**
 * Why a fighter chose what they chose: the decision log (`docs/design/combat-ai-plan.md` Part
 * 13, step 1). Every way a card is picked says which rule picked it and what it weighed
 * (`Reason`, below), so a fight can be read back move by move and a new planner has today's
 * reasons to beat. The reasons are tags on the picks themselves, written by the rule as it chose,
 * so they can't drift from what was done.
 * A shape only, importing nothing, so the fight state can hold it. A fight keeps them only when its setup asks (`CombatSetup.trace`); the story never reads them.
 */

/** Ways a plan picks (`priority.ts`): the player's, a teammate's, a foe keeping to its plan. */
export const PLAN_WHYS = [
  /** An emergency slot (healing when badly hurt, finding a hidden foe). */
  'emergency',
  /** A ladder step from the kit (the Gates, Sage Mode: `climbing.ts`). */
  'climb',
  /** A set-up from the kit: hide, hold, finish (`setups.ts`). */
  'setup',
  /** Playing for time against a killer (`survival.ts`). */
  'survival',
  /** Waiting to counter what their read of a foe's cues says is coming (`counterRead.ts`). */
  'counter-read',
  /** A summoner's call from the kit (`calling.ts`). */
  'call',
  /** Readying the charge before making for their distance (an empower, clones, an entry). */
  'charge',
  /** A step towards the distance they fight from. */
  'step-to',
  /** The first slot at this distance that would do something. */
  'slot',
  /** A later slot, because the first walks into a defence they've seen (`adapt.ts`). */
  'counter-pick',
  /** A later slot, because the foe has read the first by now (`familiarity.ts`). */
  'change-up',
  /** Nothing slotted played and someone is hidden: a look round. */
  'looking',
  /** Nothing slotted played: a plain blow or a step. */
  'improvised',
  /** The planner's best first card, planned as the round began or when a plan broke (`mind/planner/`). */
  'planned',
  /** The next card of the plan the planner made. */
  'plan-step',
] as const;

/** Ways instinct picks (`choose.ts`), in the order instinct asks them. */
export const INSTINCT_WHYS = [
  'sight',
  'senses',
  'killer',
  'kit-call',
  'kit-setup',
  'prep',
  'tool',
  'heal',
  'shelter',
  'gather',
  'entry',
  'footwork',
  'trump',
  'daze-first',
  'finisher',
  /** Among the attacks and footwork on offer, by weight (`weighing.ts`). */
  'weighted',
  /** Nothing to play: a look round or an improvised blow. */
  'nothing',
] as const;

/** What overrides a choice at the turn itself. */
export const TURN_WHYS = [
  /** A foe played the card it announced. */
  'announced',
  /** A technique thrown early to meet an elemental attack in the air (`clash.ts`). */
  'clash',
  /** A teammate's hold came first: pulling them free, or going for its caster (`struggle.ts`). */
  'aid',
  /** A foe close enough to break their hand signs: something signless, or a step back (`crowding.ts`). */
  'crowded',
] as const;

/** What changes between rounds. */
export const BETWEEN_WHYS = [
  /** The defence kept at a distance, rethought from what was thrown and how it fared (`rethink.ts`). */
  'rethink',
] as const;

export type PlanWhy = (typeof PLAN_WHYS)[number];
export type InstinctWhy = (typeof INSTINCT_WHYS)[number];
export type Why =
  PlanWhy | InstinctWhy | (typeof TURN_WHYS)[number] | (typeof BETWEEN_WHYS)[number];

/** How likely each card on offer was, when the pick was weighted. */
export interface Odds {
  readonly card: string;
  readonly share: number;
}

/** One line of the decision log. */
export interface Decision {
  /** The exchange (`PlanState.round`). */
  readonly round: number;
  /** A foe's telegraph between exchanges, anyone's turn within one, or a change between rounds. */
  readonly phase: 'announce' | 'turn' | 'between';
  readonly fighterId: string;
  /** Whether it came from their plan or their instinct (`planAdherence` decides for a foe). */
  readonly source: 'plan' | 'instinct' | 'turn' | 'between';
  readonly why: Why;
  readonly card: string;
  readonly targetId?: string;
  readonly odds?: readonly Odds[];
  /** What the choice weighed, never empty: at least the rule that chose it. */
  readonly reasons: readonly Reason[];
  /** The objective they held as they chose (`mind/objectives.ts`, in shadow). */
  readonly objective?: Objective;
}

const PLAN_SET: ReadonlySet<Why> = new Set(PLAN_WHYS);
const INSTINCT_SET: ReadonlySet<Why> = new Set(INSTINCT_WHYS);
const BETWEEN_SET: ReadonlySet<Why> = new Set(BETWEEN_WHYS);

/** Which way of choosing a reason belongs to. */
export function sourceOf(why: Why): Decision['source'] {
  if (PLAN_SET.has(why)) return 'plan';
  if (BETWEEN_SET.has(why)) return 'between';
  return INSTINCT_SET.has(why) ? 'instinct' : 'turn';
}

/**
 * What a choice weighed: compact numbers and ids, never prose, so a traced bout stays cheap to
 * keep. Each reason is written by the rule that weighed it, as it weighed it (`crowding.ts`,
 * `rethink.ts`, `mind/planner/think.ts`), or, for a plan's slots, read by the log from the very
 * round the pick was made in (`decisionLog.ts`).
 */

/** What one option came to (a worth, a score), rounded. */
export interface Valued {
  readonly card: string;
  readonly v: number;
}

/** One slot as a pick looked at it: played, or why it passed (`slotTrace.ts`). */
export interface SlotSeen {
  readonly card: string;
  readonly verdict: 'played' | TraceReason;
}

/** The rule alone: nothing else was weighed (an instinct, a teammate's hold, an announcement kept). */
export interface RuleReason {
  readonly k: 'rule';
  readonly why: Why;
  readonly card?: string;
}

/** A plan's slots at the distance it stood at, top first, down to the one that played. */
export interface SlotsReason {
  readonly k: 'slots';
  readonly band: RangeBand;
  readonly slots: readonly SlotSeen[];
}

/**
 * A thinker's look ahead (`mind/planner/`): the best it found and what it was worth, what it would
 * have done anyway and what that was worth, and how many plans it played out.
 */
export interface PlannerReason {
  readonly k: 'planner';
  readonly best: string;
  readonly bestV: number;
  readonly usual?: string;
  readonly usualV?: number;
  readonly tried: number;
}

/**
 * A cast weighed against a crowder (`crowding.ts`): who, the chance its seals come apart as
 * the caster reckons it, each card's worth after its own risk, and what a step back for room
 * was worth.
 */
export interface CrowdReason {
  readonly k: 'crowd';
  readonly foe: string;
  readonly risk: number;
  readonly options: readonly Valued[];
  readonly room: number;
}

/** A slot passed over to keep chakra for a finisher (`pacing.ts`), with the chakra in hand. */
export interface SavingReason {
  readonly k: 'saving';
  readonly card: string;
  readonly chakra: number;
}

/** Between rounds, the defence kept at a distance changed (`rethink.ts`), every candidate scored. */
export interface DefenceReason {
  readonly k: 'defence';
  readonly band: RangeBand;
  readonly from: string | null;
  readonly scores: readonly Valued[];
}

export type Reason =
  RuleReason | SlotsReason | PlannerReason | CrowdReason | SavingReason | DefenceReason;

/** A value as the log keeps it: two places are plenty to read a choice by. */
export function rounded(v: number): number {
  return Math.round(v * 100) / 100;
}

/** A foe's announcement for the next exchange, and the rule that chose it (`intent.ts`). */
export interface Announcement {
  readonly card: string;
  readonly why: Why;
  readonly odds?: readonly Odds[];
  /** The plan a thinking foe now holds (`mind/planner/`); kept on the fighter. */
  readonly planned?: HeldPlan;
  /** What the rule that chose it weighed, when the fight is traced. */
  readonly reasons?: readonly Reason[];
}
