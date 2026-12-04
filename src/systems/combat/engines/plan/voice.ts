import type { RangeBand } from '../../contract';
import type { Told } from '../../rules/telling';
import type { Approach } from '../../rules/tags';
import type { NarrationCause } from '../../storyContract';
import { claimed, type Claimed, type Claims, type Template } from './claims';
import { DODGES, SLIPS } from './defenceLines';
import { knowing, told, type Bank, type Moment, type SceneLines } from './fresh';
import { SEEN, SEEN_THROUGH } from './seenLines';
import { CLOSING_IN, DAZING, FALLING_BACK, FINDING, MISSING, SEARCHING } from './voiceScenes';

/**
 * How a planned fight tells itself: the same beat in different words, so a long fight doesn't
 * read like a ledger. Lines are templates told through `rules/telling.ts`, so the player is
 * "you" and everyone else agrees with their own grammar, and each is picked fresh by the moment
 * (`fresh.ts`), never by the fight's dice: the same fight always reads the same, and choosing
 * words never changes what happens. What lands names the attacker and then the one it lands
 * on, so the watch screen can tell who was hit (`views/fightReplay.ts`); hits themselves are
 * `hitVoice.ts`. Story text never carries numbers.
 */

export { momentOf, pick, type Moment } from './fresh';
export { hitLine, type HitTold, type Landing } from './hitVoice';
export { castLine } from './castVoice';

const bank = (
  id: string,
  lines: readonly Template[],
  again?: readonly Template[],
  scene?: SceneLines,
): Bank => ({ id, lines, ...(again ? { again } : {}), ...(scene ? { scene } : {}) });

/** Lines that say someone moved: told only where a step or a knock came off. */
const MOVED: Claims = { moved: true };
const moving = (lines: readonly string[]): Claimed[] => lines.map((l) => claimed(l, MOVED));

/** Who slipped what: the one it was aimed at, whose attack, and what it was. */
export interface SlipTold {
  readonly target: Told;
  readonly attacker: Told;
  readonly what: string;
  /** How it came (`rules/tags/approach.ts`); a blow when unsaid. */
  readonly came?: Approach;
}

/**
 * Why an attack missed: a ready Dodge, a wild attack, eyes that saw it coming, or plain luck.
 * Read from the slip's cause (`missWhy`), so the words say what the stamp says.
 */
export type MissWhy = 'dodged' | 'wide' | 'foreseen' | 'slipped';

const WIDE: Claims = { cause: ['wild'] };
const FORESEEN: Claims = { cause: ['foresaw'] };

const MISSES: Readonly<Record<'wide' | 'foreseen', Bank>> = {
  wide: bank('wide', [
    claimed('{a.poss} {what} goes wide of {t}.', WIDE),
    claimed('{a} overreach{a.es}, and the {what} sails past {t}.', WIDE),
  ]),
  foreseen: bank('foreseen', [
    claimed('{t} read{t.s} {a.poss} {what} before it comes and slip{t.s} past.', FORESEEN),
    claimed("{t.poss} eyes see the {what} coming, and {t.they}{t.'s} already elsewhere.", FORESEEN),
    claimed('{t} move{t.s} before {a} {a.does}, and the {what} slips past.', FORESEEN),
  ]),
};

/** How a slip is told, by its cause and whether a Dodge was ready and tried for it. */
export function missWhy(cause: NarrationCause | null, tried: boolean): MissWhy {
  if (cause === 'foresaw') return 'foreseen';
  if (tried) return 'dodged';
  return cause === 'wild' ? 'wide' : 'slipped';
}

/** An attack that missed, told by why (and held to the cause the line is stamped with). */
export function missLine(
  moment: Moment,
  why: MissWhy,
  slip: SlipTold,
  cause: NarrationCause | null = null,
): string {
  return told(knowing(moment, { cause }), missBank(why, slip.came ?? 'blow'), {
    t: slip.target,
    a: slip.attacker,
    what: slip.what,
  });
}

/** A Dodge or a slip is told by how the attack came (`defenceLines.ts`). */
function missBank(why: MissWhy, came: Approach): Bank {
  if (why === 'dodged') return bank(`dodge-${came}`, DODGES[came], undefined, MISSING);
  if (why === 'slipped') return bank(`slip-${came}`, SLIPS[came], undefined, MISSING);
  return MISSES[why];
}

/**
 * A technique slipped with no Dodge ready (or, an illusion, not taken in), told by why: the
 * cause is worked out first and the line is one that says it (`seenLines.ts`).
 */
export function seenLine(
  moment: Moment,
  slip: SlipTold,
  illusion: boolean,
  cause: NarrationCause | null,
): string {
  const lines = illusion ? SEEN_THROUGH : SEEN;
  const cast = { t: slip.target, a: slip.attacker, what: slip.what };
  return told(knowing(moment, { cause }), lines, cast);
}

const STEPS: Readonly<Record<RangeBand, Bank>> = {
  close: bank(
    'step-in',
    moving([
      '{a} close{a.s} in.',
      '{a} dart{a.s} in close.',
      '{a} keep{a.s} low and come{a.s} in under {f.poss} guard, inside {f.poss} reach.',
    ]),
    moving(['{a} close{a.s} in again.']),
    CLOSING_IN,
  ),
  mid: bank(
    'step-mid',
    moving(['{a} close{a.s} the gap to mid range.', '{a} come{a.s} in to mid range.']),
  ),
  far: bank(
    'step-far',
    moving(['{a} fall{a.s} back out of reach.', '{a} spring{a.s} back to far range.']),
    undefined,
    FALLING_BACK,
  ),
};

const BACK_TO_MID = bank(
  'step-back',
  moving(['{a} fall{a.s} back to mid range.', '{a} give{a.s} ground to mid range.']),
);

/** A step that came off: who moved, where to, which way, and the foe they moved on. */
export interface StepTold {
  readonly actor: Told;
  readonly to: RangeBand;
  readonly closing: boolean;
  readonly foe?: Told;
}

/** A step that lands where it meant to: in close, the gap closed, or ground given. */
export function stepLine(moment: Moment, step: StepTold): string {
  const steps = step.to === 'mid' && !step.closing ? BACK_TO_MID : STEPS[step.to];
  return told(knowing(moment, { moving: true }), steps, {
    a: step.actor,
    f: step.foe ?? step.actor,
  });
}

/** What a step was for, in words: "close in", "get back out of reach". */
const GOALS: Readonly<Record<RangeBand, string>> = {
  close: 'close in',
  mid: 'reach mid range',
  far: 'get back out of reach',
};

const BLOCKED = bank(
  'blocked',
  [
    '{a} make{a.s} to {goal}, but {f} won’t allow it.',
    '{f} cut{f.s} {a} off before {a.they} can {goal}.',
    '{a} feint{a.s}, looking to {goal}, and {f} {f.does}n’t bite.',
  ],
  [
    '{a} make{a.s} another try, and {f} shut{f.s} it down again.',
    'Once more {a} press{a.es} to {goal}, and once more {f} turn{f.s} {a.them} back.',
    '{f} see{f.s} the next try coming too, and {a} get{a.s} nowhere.',
  ],
);

/** A step the foe won't allow. */
export function blockedStepLine(moment: Moment, actor: Told, to: RangeBand, foe: Told): string {
  return told(moment, BLOCKED, { a: actor, f: foe, goal: GOALS[to] });
}

const DAZED = bank(
  'dazed',
  [
    '{t} {t.is} dazed, and the ground tilts under {t.them}.',
    '{t} reel{t.s}, the world spinning.',
    '{t} stagger{t.s}, dazed.',
  ],
  undefined,
  DAZING,
);

/** A daze takes hold. */
export function dazeLine(moment: Moment, target: Told): string {
  return told(moment, DAZED, { t: target });
}

const REELING = bank('reeling', [
  '{a} stand{a.s} blinking while the exchange goes by without {a.them}.',
  '{a} shake{a.s} {a.their} head, still reeling.',
  '{a} can’t find {a.their} feet yet.',
]);

/** A dazed fighter's lost turn. */
export function reelingLine(moment: Moment, actor: Told): string {
  return told(moment, REELING, { a: actor });
}

const EMPTY_SEARCH = bank(
  'search',
  [
    '{a} search{a.es} the field and find{a.s} no one.',
    '{a} scan{a.s} the field and see{a.s} nothing.',
    '{a} look{a.s} hard at every place a body could hide, and find{a.s} none.',
  ],
  [
    '{a} search{a.es} again, and still find{a.s} no one.',
    '{a} look{a.s} again, with no more luck.',
    '{a} sweep{a.s} the field once more and turn{a.s} up nothing.',
  ],
  SEARCHING,
);

/** A search that finds no one. */
export function emptySearchLine(moment: Moment, actor: Told): string {
  return told(moment, EMPTY_SEARCH, { a: actor });
}

const FOUND = bank(
  'found',
  ['{a} spot{a.s} {found}.', '{a.poss} eyes snap to {found}.', '{a} pick{a.s} out {found}.'],
  undefined,
  FINDING,
);

/** A search that finds someone. */
export function foundLine(moment: Moment, actor: Told, found: readonly Told[]): string {
  return told(moment, FOUND, { a: actor, found });
}

/** A counter told of the blow the line before told. */
const BACK: Claims = { pointsBack: true };
const COUNTER = bank('counter', [
  claimed('{t} counter{t.s} before the blow is finished.', BACK),
  claimed('{t} answer{t.s} the blow with one of {t.their} own.', BACK),
  claimed('{t} turn{t.s} the attack back on its owner.', BACK),
]);

/** A counter landing on the one who struck. */
export function counterLine(moment: Moment, target: Told): string {
  return told(moment, COUNTER, { t: target });
}

const CHARGE = bank('charge', [
  '{a} charge{a.s} in with {what}.',
  '{a} launch{a.es} into {what}.',
  '{a} hurl{a.s} {a.themself} forward into {what}.',
]);

/** Someone charging in with an entry (it may yet be met by a hold-off). */
export function chargeLine(moment: Moment, actor: Told, technique: string): string {
  return told(moment, CHARGE, { a: actor, what: technique });
}
