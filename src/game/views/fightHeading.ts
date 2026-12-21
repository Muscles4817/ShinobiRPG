import { capitalise, numberWord } from '@/core';
import {
  RANGE_BANDS,
  REACTION_SETTING,
  RANGE_LABEL,
  type CombatSide,
  type CombatView,
  type FieldLine,
  type RangeBand,
} from '@/systems/combat';
import { SLOT_PHRASE } from '@/systems/time';

import type { FightPlace } from './header';

/**
 * The words at the top of a fight's planning screen (`docs/design/fight-screen-plan.md`): the
 * round, where it happens and how many stand on each side; one line saying what matters on the
 * field this round; and the defence kept ready at each distance, the one where you stand marked.
 */

/** Where a blow lands, for the defence that meets it there. */
const WHERE_HIT: Readonly<Record<RangeBand, string>> = {
  close: 'Up close',
  mid: 'At mid range',
  far: 'Far off',
};

/** The largest count written in words (`numberWord`). */
const WORDS_UP_TO = 12;

/** Only so many of the field's lines are told, the rest left to the scene. */
const LINES_TOLD = 3;

export interface FightHeading {
  readonly title: string;
  /** Where, when, and how many a side: "Tōrōgakure in the evening, three against two". */
  readonly phrase: string;
}

/** Counted in words while there are words for it, else in figures (a heading, not story text). */
function counted(n: number): string {
  return n > 0 && n <= WORDS_UP_TO ? numberWord(n) : n === 0 ? 'none' : String(n);
}

function standing(view: CombatView, side: CombatSide): number {
  return view.combatants.filter((c) => c.side === side && c.health > 0).length;
}

export function fightHeading(
  view: CombatView,
  place: Pick<FightPlace, 'where' | 'slot'>,
): FightHeading {
  const round = capitalise(`round ${counted(view.round)}`);
  const [ours, theirs] = [standing(view, 'player'), standing(view, 'enemy')];
  const odds =
    ours === 1 && theirs === 1 ? 'one on one' : `${counted(ours)} against ${counted(theirs)}`;
  return {
    title: view.called ? `${round}, stopped` : round,
    phrase: `${place.where} ${SLOT_PHRASE[place.slot]}, ${odds}`,
  };
}

type Told = (from: string, to: string, you: boolean) => string;

const TOLD: Readonly<Record<FieldLine['kind'], Told>> = {
  'open-shot': (from, to, you) => `${from} ${you ? 'have' : 'has'} an open shot at ${to}`,
  'hold-off': (from, to, you) => `${from} ${you ? 'have' : 'has'} something ready for ${to}`,
  closing: (from, to, you) => `${from} ${you ? 'are' : 'is'} closing in on ${to}`,
};

/** What matters on the field this round, in a sentence: the shots open, the hold-offs, the closing. */
export function fieldNote(view: CombatView): string | null {
  // Watching a fight, no one on it is you.
  const you = view.watched ? undefined : view.combatants.find((c) => c.side === 'player')?.id;
  const name = (id: string): string =>
    id === you ? 'you' : (view.combatants.find((c) => c.id === id)?.name ?? 'someone');
  const lines = (view.spacing?.lines ?? []).slice(0, LINES_TOLD);
  if (lines.length === 0) return null;
  return lines
    .map((l) => `${capitalise(TOLD[l.kind](name(l.from), name(l.to), l.from === you))}.`)
    .join(' ');
}

export interface ReadyDefence {
  readonly band: RangeBand;
  /** Where that is, in words: "Up close". */
  readonly where: string;
  /** What the defence is: "Guard", or "Nothing" when none is kept there. */
  readonly defence: string;
  /** Whether a defence is kept there at all. */
  readonly held: boolean;
  /** Where you stand now: this one answers the next blow. */
  readonly here: boolean;
}

/** The defence you keep ready at each distance (`readinessTable.ts`), as your card table sets it. */
export function readyDefences(view: CombatView): readonly ReadyDefence[] {
  if (!view.options.some((o) => o.setting === REACTION_SETTING)) return [];
  const yours = view.options.filter(
    (o) => o.setting === REACTION_SETTING && o.owner === undefined && o.selected,
  );
  return RANGE_BANDS.map((band) => {
    const kept = yours.find((o) => o.group === RANGE_LABEL[band]);
    return {
      band,
      where: WHERE_HIT[band],
      defence: kept?.label ?? 'Nothing',
      held: kept !== undefined,
      here: band === view.range,
    };
  });
}
