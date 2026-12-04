import type { Approach } from '../../rules/tags';
import type { Told } from '../../rules/telling';
import { SWAPS } from './defenceLines';
import type { HoldOffReason } from '../../rules/zoning';
import { claimed, type Claims } from './claims';
import { knowing, told, within, type Bank, type Moment } from './fresh';
import { RUNNING_IN, THROWN_BACK, VANISHING } from './voiceScenes';

/**
 * The fight's voice for the field rather than the blows (`voice.ts` has those): someone thrown
 * across it or dragged in, illusions taking hold and lifting, a hidden fighter slipping away or
 * being traced, a swap out of harm. Picked fresh by the moment, never the dice; no numbers.
 */

/** Lines that say the one knocked (`{t}`) moved: a knock is told only where it moved them. */
const KNOCKED: Claims = { moved: 't' };
const knocked = (lines: readonly string[]) => lines.map((line) => claimed(line, KNOCKED));

const DRAGGED: Bank = {
  id: 'dragged',
  lines: knocked([
    '{t} {t.is} dragged in close.',
    '{t} {t.is} hauled in, face to face.',
    '{t} {t.is} yanked off {t.their} feet and into reach.',
  ]),
};

const THROWN: Bank = {
  id: 'thrown',
  lines: knocked([
    '{t} {t.is} thrown back to {where} range.',
    '{t} {t.is} sent skidding back to {where} range.',
    '{t} tumble{t.s} away to {where} range.',
  ]),
  scene: THROWN_BACK,
};

/** Someone thrown back to a distance, or dragged in close (told only where it moved them). */
export function knockLine(moment: Moment, target: Told, where: string, closer: boolean): string {
  return told(knowing(moment, { moving: true }), closer ? DRAGGED : THROWN, { t: target, where });
}

/** An illusionist's hit that brought their illusion in with it (`react.ts`). */
const RODE: Claims = { cause: ['carried-illusion'], pointsBack: true };

const CONFUSED: Bank = {
  id: 'confused',
  lines: [
    claimed('{a.poss} illusion rides in on the blow, and {t.poss} senses swim.', RODE),
    claimed('The blow carries {a.poss} illusion with it, and {t} lose{t.s} the field.', RODE),
    claimed('With the blow comes {a.poss} illusion, folding the world around {t}.', RODE),
    claimed('{a.poss} illusion takes hold of {t}, and the field swims.', {
      cause: ['carried-illusion'],
    }),
  ],
};

/** An illusionist's hit confuses its target: the illusion rode in on the blow. */
export function confusedLine(moment: Moment, target: Told, caster: Told): string {
  return told(knowing(moment, { cause: 'carried-illusion' }), CONFUSED, { t: target, a: caster });
}

const CLEAR_HEAD: Bank = {
  id: 'clear-head',
  lines: [
    '{a} shake{a.s} off the illusion.',
    '{a} bite{a.s} down and the world snaps back into place.',
    '{a} break{a.s} free of the illusion.',
  ],
};

/** Someone shakes an illusion off. */
export function clearHeadLine(moment: Moment, actor: Told): string {
  return told(moment, CLEAR_HEAD, { a: actor });
}

const REHIDE: Bank = {
  id: 'rehide',
  lines: [
    '{a} melt{a.s} back into the illusion.',
    '{a} fade{a.s} out of sight again.',
    '{a} {a.is} gone again, and the air where {a.they} stood is empty.',
  ],
  scene: VANISHING,
};

/** An illusionist slips back out of sight. */
export function rehideLine(moment: Moment, actor: Told): string {
  return told(moment, REHIDE, { a: actor });
}

const DISPEL: Bank = {
  id: 'dispel',
  lines: [
    '{a} form{a.s} the seal to break illusions.',
    '{a} press{a.es} {a.their} palms together and push the illusions back.',
    '{a} snap{a.s} through the release seal.',
  ],
};

const DISPEL_HOLDS: Bank = {
  id: 'dispel-holds',
  lines: ['The illusion holds.', 'The illusion bends, then settles again.', 'Nothing gives.'],
};

const DISPEL_BREAKS: Bank = {
  id: 'dispel-breaks',
  lines: [
    'The illusion shatters.',
    'The illusion tears like wet paper.',
    'The air clears at once.',
  ],
};

/** Someone forms the seal to break illusions. */
export function dispelLine(moment: Moment, actor: Told): string {
  return told(moment, DISPEL, { a: actor });
}

/** Whether a hiding one's illusion broke under it. */
export function dispelledLine(moment: Moment, broke: boolean): string {
  return told(moment, broke ? DISPEL_BREAKS : DISPEL_HOLDS, {});
}

const TRACED: Bank = {
  id: 'traced',
  lines: [
    '{v} trace{v.s} the illusion back to {a}.',
    claimed('{v} follow{v.s} the blow back to {a}.', { pointsBack: true }),
    '{v} catch{v.es} the thread of the illusion and find{v.s} {a}.',
  ],
};

/** A hidden attacker traced back by the one they struck. */
export function tracedLine(moment: Moment, victim: Told, actor: Told): string {
  return told(moment, TRACED, { v: victim, a: actor });
}

/** A substitution taking a hit in its owner's place. */
export interface SwapTold {
  readonly target: Told;
  readonly attacker: Told;
  /** The attack swapped out of. */
  readonly what: string;
  /** The substitution's name. */
  readonly jutsu: string;
  /** How the attack came (`rules/tags/approach.ts`); a blow when unsaid. */
  readonly came?: Approach;
}

/** A substitution takes a hit in its owner's place. */
export function swapLine(moment: Moment, swap: SwapTold): string {
  const came = swap.came ?? 'blow';
  const lines = { id: `swap-${came}`, lines: SWAPS[came] };
  return told(moment, lines, {
    t: swap.target,
    a: swap.attacker,
    what: swap.what,
    jutsu: swap.jutsu,
  });
}

const THROUGH: Bank = {
  id: 'through',
  lines: [
    '{c} slip{c.s} through {h.poss} fire.',
    '{c} weave{c.s} in under {h.poss} fire.',
    '{c} run{c.s} the gauntlet of {h.poss} fire and come{c.s} out the other side.',
  ],
  scene: RUNNING_IN,
};

/** Someone stepping in gets through a hold-off. */
export function throughLine(moment: Moment, closer: Told, holder: Told): string {
  return told(moment, THROUGH, { c: closer, h: holder });
}

const PUSHED_THROUGH: Bank = {
  id: 'pushed-through',
  lines: [
    '{c} take{c.s} it and keep{c.s} coming.',
    '{c} shrug{c.s} it off and close{c.s} the gap.',
    'It stings, but it doesn’t stop {c}.',
  ],
  scene: RUNNING_IN,
};

/** Someone stepping in takes a hold-off's light hit and comes on regardless. */
export function pushedThroughLine(moment: Moment, closer: Told, holder: Told): string {
  return told(moment, PUSHED_THROUGH, { c: closer, h: holder });
}

const HELD_OFF: Bank = {
  id: 'held-off',
  lines: [
    '{h} keep{h.s} {c} off.',
    '{h} won’t let {c} close.',
    '{h} meet{h.s} {c.poss} rush head on.',
  ],
};

/** A hold-off stops someone stepping in. */
export function heldOffLine(moment: Moment, holder: Told, closer: Told): string {
  return told(moment, HELD_OFF, { h: holder, c: closer });
}

/** Why a hold-off stopped someone: what the holder fired, and what beat the one closing in. */
export interface HeldOffTold {
  readonly holder: Told;
  readonly closer: Told;
  readonly what: string;
  readonly why: HoldOffReason;
}

const WHY: Readonly<Record<HoldOffReason, Bank>> = {
  wide: {
    id: 'why-wide',
    lines: [
      '{h.poss} {what} is too wide to slip, however fast {c} move{c.s}.',
      'There is no gap in {h.poss} {what} for {c} to slip through.',
    ],
  },
  vast: {
    id: 'why-vast',
    lines: [
      'Nothing outruns {h.poss} {what}, {c} included.',
      '{h.poss} {what} fills the field, and {c} {c.has} nowhere to go.',
    ],
  },
  aim: {
    id: 'why-aim',
    lines: [
      '{h} read{h.s} {c.poss} rush and put{h.s} the {what} right in its path.',
      '{h} {h.has} {c.poss} line before {c.they} can take it.',
    ],
  },
  timing: {
    id: 'why-timing',
    lines: [
      '{c} {c.is} the quicker, but {h} time{h.s} the {what} perfectly.',
      '{h} wait{h.s} for {c} to commit, then fire{h.s}.',
    ],
  },
};

export function heldOffWhy(moment: Moment, held: HeldOffTold): string {
  const { holder, closer, what } = held;
  return told(within(moment, 'why'), WHY[held.why], { h: holder, c: closer, what });
}
