/**
 * The rules a fighter's choice can come from, by way of choosing (`decisionLog.ts`): names only.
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
  /** What a thinker holds foes off with at a distance, played out (`mind/planner/holdOff.ts`). */
  'rethink-hold',
] as const;

/** What a fighter keeps ready at each distance, kind by kind (`readyKinds.ts`). */
export const READY_KINDS = ['defence', 'holdOff'] as const;
export type ReadyKind = (typeof READY_KINDS)[number];

/** How the log names a change to each kind of readiness between rounds. */
export const RETHINK_WHY: Readonly<Record<ReadyKind, (typeof BETWEEN_WHYS)[number]>> = {
  defence: 'rethink',
  holdOff: 'rethink-hold',
};

export type PlanWhy = (typeof PLAN_WHYS)[number];
export type InstinctWhy = (typeof INSTINCT_WHYS)[number];
export type Why =
  PlanWhy | InstinctWhy | (typeof TURN_WHYS)[number] | (typeof BETWEEN_WHYS)[number];

/** Which way of choosing a decision came from. */
export type DecisionSource = 'plan' | 'instinct' | 'turn' | 'between';

const PLAN_SET: ReadonlySet<Why> = new Set(PLAN_WHYS);
const INSTINCT_SET: ReadonlySet<Why> = new Set(INSTINCT_WHYS);
const BETWEEN_SET: ReadonlySet<Why> = new Set(BETWEEN_WHYS);

/** Which way of choosing a reason belongs to. */
export function sourceOf(why: Why): DecisionSource {
  if (PLAN_SET.has(why)) return 'plan';
  if (BETWEEN_SET.has(why)) return 'between';
  return INSTINCT_SET.has(why) ? 'instinct' : 'turn';
}
