import { landingProblem } from '@/systems/combat';
import type { StatGrade } from '@/systems/stats';
import type {
  Accuracy,
  Delivery,
  Discipline,
  Element,
  MoveDistance,
  TechniqueDef,
  TechniqueEffect,
  TechniqueNeeds,
} from '@/systems/techniques';

import { deliveryChoices, deliveryFrom, deliveryProblems, deliverySettled } from './delivery';
import { shelfForRank } from './shelving';
import { BOOSTABLE, isMadeVerb, VERB_FIELDS, type MadeVerb, type VerbField } from './verbFields';

/**
 * A technique being made in the editor, as its form holds it, and the `TechniqueDef` it becomes.
 * Only what the form offers is here; the rest of a technique (levels, ladders, stages, combos)
 * stays the pack's to write. Its chakra cost is never written: the fight charges what the
 * technique does (`chakraWorth`), so a made technique can't be cheap for what it is.
 */

export type EffectOption = string | number | boolean | readonly string[];

export interface DraftEffect {
  readonly verb: MadeVerb;
  readonly power: number;
  /** The verb's own fields (`VERB_FIELDS`), by key; anything else is dropped. */
  readonly options: Readonly<Record<string, EffectOption>>;
}

export interface TechniqueDraft {
  readonly name: string;
  readonly description: string;
  readonly discipline: Discipline;
  /** How it reaches its target; null where its verbs or art settle it, or it was never said. */
  readonly delivery: Delivery | null;
  readonly element: Element | null;
  readonly rank: StatGrade;
  readonly accuracy: Accuracy;
  /** The distances it works at; null: its art's usual reach. */
  readonly reach: readonly MoveDistance[] | null;
  readonly effects: readonly DraftEffect[];
  readonly lethal: boolean;
  readonly oncePerFight: boolean;
  /** Only someone of its element's nature can use it. */
  readonly needsNature: boolean;
  /** A body move that moulds chakra: it costs chakra, not breath. */
  readonly moulded: boolean;
  /** Taught in the home village, on the shelf its rank belongs on (`shelving.ts`). */
  readonly taught: boolean;
}

/** The most an effect's power may be (the strongest authored hit is in the thirties). */
export const MAX_POWER = 40;
/** The most effects one technique does. */
export const MAX_EFFECTS = 4;
/** What studying a technique takes, by rank: the middle of what the packs write. */
const DIFFICULTY: Readonly<Record<StatGrade, number>> = {
  E: 30,
  D: 55,
  C: 80,
  B: 105,
  A: 140,
  S: 175,
};
const BODY_ARTS: readonly Discipline[] = ['taijutsu', 'kenjutsu'];
const WOUNDING: readonly MadeVerb[] = ['damage', 'break', 'area'];
const DEFAULT_DESCRIPTION = 'A technique made in the editor.';

export const BLANK_DRAFT: TechniqueDraft = {
  name: '',
  description: '',
  discipline: 'ninjutsu',
  delivery: null,
  element: null,
  rank: 'D',
  accuracy: 'steady',
  reach: null,
  effects: [{ verb: 'damage', power: 12, options: {} }],
  lethal: false,
  oncePerFight: false,
  needsNature: false,
  moulded: false,
  taught: false,
};

/** A fresh effect of a verb: a middling power and nothing chosen yet. */
export function blankEffect(verb: MadeVerb): DraftEffect {
  return { verb, power: 10, options: {} };
}

/** A field's value as the technique keeps it, or undefined where the verb's default holds. */
function kept(field: VerbField, value: EffectOption | undefined): EffectOption | undefined {
  switch (field.kind) {
    case 'choice':
      return typeof value === 'string' && field.values.includes(value) ? value : undefined;
    case 'flag':
      return value === true ? true : undefined;
    case 'count':
      return Number.isInteger(value) && value !== field.unset ? value : undefined;
    case 'stats':
      return Array.isArray(value) &&
        value.length > 0 &&
        value.every((s: unknown) => (BOOSTABLE as readonly unknown[]).includes(s))
        ? value
        : undefined;
  }
}

/** The effect a draft's effect becomes: its verb, its power and the fields it set. */
export function effectOf(effect: DraftEffect): TechniqueEffect {
  const extras = VERB_FIELDS[effect.verb].flatMap((field) => {
    const value = kept(field, effect.options[field.key]);
    return value === undefined ? [] : [[field.key, value] as const];
  });
  // Built only from the fields `VERB_FIELDS` declares for this verb, each of the type its kind
  // says, and the checker (`draftProblems`) refuses a draft missing one a verb needs.
  return {
    verb: effect.verb,
    power: effect.power,
    ...Object.fromEntries(extras),
  } as TechniqueEffect;
}

function needsOf(draft: TechniqueDraft): TechniqueNeeds | null {
  const needs: TechniqueNeeds = {
    ...(draft.discipline === 'kenjutsu' ? { weapon: 'blade' as const } : {}),
    ...(draft.needsNature && draft.element ? { nature: draft.element } : {}),
  };
  return Object.keys(needs).length > 0 ? needs : null;
}

/** The technique a draft becomes, under the id it is kept by. */
export function madeTechnique(draft: TechniqueDraft, id: string): TechniqueDef {
  const needs = needsOf(draft);
  const moulded = draft.moulded && BODY_ARTS.includes(draft.discipline);
  const effects = draft.effects.map(effectOf);
  const delivery = reachSettled(draft) ? null : draft.delivery;
  return {
    id,
    name: draft.name.trim(),
    description: draft.description.trim() || DEFAULT_DESCRIPTION,
    discipline: draft.discipline,
    ...(draft.element ? { element: draft.element } : {}),
    effects,
    chakraCost: 0,
    rank: draft.rank,
    difficulty: DIFFICULTY[draft.rank],
    ...(needs ? { needs } : {}),
    ...(draft.accuracy !== 'steady' ? { accuracy: draft.accuracy } : {}),
    ...(draft.reach ? { reach: draft.reach } : {}),
    ...(draft.lethal ? { lethal: true as const } : {}),
    ...(draft.oncePerFight ? { oncePerFight: true as const } : {}),
    ...(moulded ? { moulded: true as const } : {}),
    ...(delivery ? { tags: { delivery: [delivery] } } : {}),
  };
}

function draftEffectOf(effect: TechniqueEffect): DraftEffect | null {
  if (!isMadeVerb(effect.verb)) return null;
  // Read field by field as the verb declares them; each value is checked before it is kept.
  const raw: Readonly<Record<string, unknown>> = { ...effect };
  const options = VERB_FIELDS[effect.verb].flatMap((field) => {
    const value = raw[field.key];
    const ok = ['string', 'number', 'boolean'].includes(typeof value) || Array.isArray(value);
    return ok ? [[field.key, value as EffectOption] as const] : [];
  });
  return { verb: effect.verb, power: effect.power, options: Object.fromEntries(options) };
}

/** A made technique back in its form, to change it. */
export function draftOf(def: TechniqueDef): TechniqueDraft {
  return {
    name: def.name,
    description: def.description === DEFAULT_DESCRIPTION ? '' : def.description,
    discipline: def.discipline,
    // What its maker wrote, not what the fight reads: an unwritten one stays to be said.
    delivery: deliveryFrom(def.tags?.delivery, def.discipline),
    element: def.element ?? null,
    rank: def.rank,
    accuracy: def.accuracy ?? 'steady',
    reach: def.reach ?? null,
    effects: def.effects.flatMap((e) => draftEffectOf(e) ?? []),
    lethal: def.lethal === true,
    oncePerFight: def.oncePerFight === true,
    needsNature: def.needs?.nature !== undefined,
    moulded: def.moulded === true,
    // Whether it is taught is kept beside it in the edits; `madeDraft` reads it from there.
    taught: false,
  };
}

function fieldProblem(field: VerbField, value: EffectOption | undefined): string | null {
  switch (field.kind) {
    case 'choice':
      return field.unset === null && kept(field, value) === undefined
        ? `choose what it ${field.label.toLowerCase()}`
        : null;
    case 'flag':
      return null;
    case 'count': {
      if (value === undefined)
        return field.unset === null ? `set ${field.label.toLowerCase()}` : null;
      const ok = typeof value === 'number' && value >= field.min && value <= field.max;
      return ok ? null : `keep ${field.label.toLowerCase()} from ${field.min} to ${field.max}`;
    }
    case 'stats':
      return kept(field, value) === undefined ? 'choose at least one stat it raises' : null;
  }
}

function effectProblems(effect: DraftEffect, n: number): string[] {
  const where = `Effect ${n}`;
  const power =
    Number.isInteger(effect.power) && effect.power >= 1 && effect.power <= MAX_POWER
      ? []
      : [`${where}: power runs from 1 to ${MAX_POWER}.`];
  const fields = VERB_FIELDS[effect.verb].flatMap((field) => {
    const problem = fieldProblem(field, effect.options[field.key]);
    return problem ? [`${where}: ${problem}.`] : [];
  });
  return [...power, ...fields];
}

/** Whether an effect is whole: its power in range and every field its verb needs set. */
export function effectReady(effect: DraftEffect): boolean {
  return effectProblems(effect, 1).length === 0;
}

/**
 * A move that strikes is an entry, and an entry names where it lands: the fight reads one that
 * named nowhere as no entry at all (`isEntry`, below the fighter model that knows their home).
 */
function landingProblems(effects: readonly DraftEffect[]): string[] {
  return landingProblem({ effects: effects.map(effectOf) }) === null
    ? []
    : ['A move that strikes must say where it lands.'];
}

/** Why a draft can't be kept yet, in words; none when it is ready. */
export function draftProblems(draft: TechniqueDraft): string[] {
  const { effects } = draft;
  return [
    ...(draft.name.trim() ? [] : ['Give it a name.']),
    ...(effects.length === 0 ? ['Give it something to do.'] : []),
    ...(effects.length > MAX_EFFECTS ? [`Keep it to ${MAX_EFFECTS} effects.`] : []),
    ...effects.flatMap((e, i) => effectProblems(e, i + 1)),
    ...landingProblems(effects),
    ...(draft.reach?.length === 0 ? ['Let it reach at least one distance.'] : []),
    ...(draft.lethal && !effects.some((e) => WOUNDING.includes(e.verb))
      ? ['Only a technique that wounds can kill in one strike.']
      : []),
    ...(draft.needsNature && !draft.element ? ['Give it an element to need a nature.'] : []),
    ...(draft.taught && shelfForRank(draft.rank) === null
      ? ['An S technique can’t be taught in the village.']
      : []),
  ];
}

/**
 * Why a draft can't be kept from the form, in words: what `draftProblems` asks, and how it
 * reaches where nothing settles it. Only the form asks the second: a technique made before the
 * forge asked is still read back (`madeFrom`), fighting by its art's guess until it is said.
 */
export function keepProblems(draft: TechniqueDraft): string[] {
  const asked = asksDelivery(draft) ? deliveryProblems(draft.discipline, draft.delivery) : [];
  return [...draftProblems(draft), ...asked];
}

/**
 * Whether the draft's verbs or art settle how it reaches. Every effect counts, finished or not, so
 * the form, its checker and the technique it makes decide from the same list.
 */
function reachSettled(draft: TechniqueDraft): boolean {
  return deliverySettled({ discipline: draft.discipline, effects: draft.effects.map(effectOf) });
}

/** Whether the form asks how the draft reaches: nothing in its verbs or art settles it. */
export function asksDelivery(draft: TechniqueDraft): boolean {
  return !reachSettled(draft);
}

/**
 * The draft moved to another art. A way of reaching it chose is kept only while the new art still
 * asks for one and offers it; otherwise it is let go, to be chosen again if asked.
 */
export function withDiscipline(draft: TechniqueDraft, discipline: Discipline): TechniqueDraft {
  const moved = { ...draft, discipline };
  const offered = draft.delivery !== null && deliveryChoices(discipline).includes(draft.delivery);
  return { ...moved, delivery: offered && asksDelivery(moved) ? draft.delivery : null };
}
