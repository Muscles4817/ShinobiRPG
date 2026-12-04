import { atEachLevel } from '@/systems/techniques';
import { clamp } from '@/core';

import type {
  BodySize,
  CombatantSetup,
  CombatantView,
  CombatForm,
  CombatGrammar,
  CombatItem,
  CombatPerk,
  CombatProvision,
  CombatSide,
  CombatTechnique,
  CombatTrait,
} from '../contract';
import type { CombatGear } from '../gearContract';
import type { CombatMind } from '../mindContract';
import { armouredAttributes } from './armour';
import { savedGear } from './savedGear';
import { chakraWorth } from './worth';
import { startsHidden } from './conditions';
import { unstableCostScale } from './unstable';
import type { EffectUse } from './verbs';

/**
 * The fighter shape and formulas the newer engines share. Each engine extends `Body` with its
 * own fields (block, momentum, plans) but hits and resists the same way (`damage.ts`,
 * `defence.ts`), so comparing fight styles compares the styles, not different maths.
 */

export interface Body {
  readonly id: string;
  readonly name: string;
  /** What the story calls them (`CombatantSetup.called`). */
  readonly called?: string;
  readonly grammar?: CombatGrammar;
  readonly tag?: string;
  /** What they are and what their plain strike is called, for the story only. */
  readonly form?: CombatForm;
  readonly blow?: string;
  readonly side: CombatSide;
  readonly isPlayer: boolean;
  readonly attributes: CombatantSetup['attributes'];
  readonly health: number;
  readonly maxHealth: number;
  readonly chakra: number;
  readonly maxChakra: number;
  readonly techniques: readonly CombatTechnique[];
  readonly nature?: CombatantSetup['nature'];
  readonly perks: readonly CombatPerk[];
  /** Perks kept covered until revealed (`veil.ts`). */
  readonly veiled?: readonly CombatPerk[];
  /** Perks uncovered this fight, paid for each exchange (`veil.ts`). */
  readonly revealed?: readonly CombatPerk[];
  readonly traits: readonly CombatTrait[];
  /** Hidden in an illusion: can't be targeted until found. */
  readonly hidden: boolean;
  /** Turns of confusion left: actions may misfire. */
  readonly confused: number;
  /** The body moves a plain strike plays from, as chosen (`CombatantSetup.repertoire`). */
  readonly repertoire?: readonly string[];
  /** The chains a strike may open, as built (`CombatantSetup.chains`). */
  readonly chains?: readonly (readonly string[])[];
  /** Tools still in the pouch (only the player carries any). */
  readonly items: readonly CombatItem[];
  /** Equipped gear (`gearContract.ts`): always known, none being empty hands and no armour. */
  readonly gear: CombatGear;
  /** A body bigger or smaller than a human's (`size.ts`); absent for human-sized. */
  readonly size?: BodySize;
  /** What a meal brought into the fight (`provisions.ts`); absent for most. */
  readonly provisions?: readonly CombatProvision[];
  /** The mind they share with other bodies of their side (`minds.ts`); absent: their own. */
  readonly mind?: CombatMind;
  /** How they want to fight, as set (`CombatantSetup.fighting`). */
  readonly fighting?: CombatantSetup['fighting'];
}

export function bodyFrom(setup: CombatantSetup, side: CombatSide, isPlayer = false): Body {
  const traits = setup.traits ?? [];
  return {
    ...setup,
    // Armour slows its wearer for the whole fight (`armour.ts`).
    attributes: armouredAttributes(setup.attributes, setup.gear),
    // A technique cast at several sizes is a card for each (`systems/techniques/levels.ts`).
    techniques: setup.techniques.flatMap(atEachLevel),
    side,
    isPlayer,
    perks: setup.perks ?? [],
    traits,
    // A mind's source stands off the field, unseen until it is found (`minds.ts`).
    hidden: startsHidden({ traits }) || setup.mind?.source === true,
    confused: 0,
    items: setup.items ?? [],
    gear: setup.gear ?? {},
  };
}

type KitField = 'traits' | 'hidden' | 'confused' | 'items' | 'gear';

/**
 * Bodies from saves made before traits, tools and known gear lack those fields; fill them in (a
 * body with no gear is armed for its arts, `savedGear.ts`).
 */
export function withKit<B extends Omit<Body, KitField>>(
  b: B & Partial<Pick<Body, KitField>>,
): B & Pick<Body, KitField> {
  return {
    ...b,
    traits: b.traits ?? [],
    hidden: b.hidden ?? false,
    confused: b.confused ?? 0,
    items: b.items ?? [],
    gear: savedGear(b),
  };
}

/** Can be picked as a target: alive and not hidden. */
export function targetable(b: Pick<Body, 'health' | 'hidden'>): boolean {
  return b.health > 0 && !b.hidden;
}

/** Statuses every engine shows for the shared conditions. */
export function conditionStatuses(b: Pick<Body, 'hidden' | 'confused'>): string[] {
  return [...(b.hidden ? ['Hidden'] : []), ...(b.confused > 0 ? ['Confused'] : [])];
}

export function alive(b: Pick<Body, 'health'>): boolean {
  return b.health > 0;
}

export function hasPerk(b: Pick<Body, 'perks'>, perk: CombatPerk): boolean {
  return b.perks.includes(perk);
}

export function viewOf(b: Body, statuses: readonly string[], intent?: string): CombatantView {
  return {
    id: b.id,
    name: b.name,
    ...(b.tag === undefined ? {} : { tag: b.tag }),
    side: b.side,
    health: b.health,
    maxHealth: b.maxHealth,
    chakra: b.chakra,
    maxChakra: b.maxChakra,
    statuses: alive(b) ? [...conditionStatuses(b), ...statuses] : ['Down'],
    ...(intent === undefined ? {} : { intent }),
    targetable: targetable(b),
  };
}

/** Turns a daze or seal lasts: stronger effects hold longer. */
export function holdTurns(effect: Pick<EffectUse['effect'], 'power'>): number {
  return effect.power >= 12 ? 2 : 1;
}

/**
 * Chakra control at which a spin (Palm Rotation) costs half its technique each time it turns
 * something aside: finer control, a lighter flick of chakra from every point at once.
 */
const SPIN_CONTROL_PIVOT = 20;

/** What one turn of a spin costs: its technique's cost, eased by its user's chakra control. */
export function spinCost(
  user: Pick<Body, 'attributes'>,
  technique: Pick<CombatTechnique, 'chakraCost' | 'unstable' | 'rank'>,
): number {
  const control = Math.max(0, user.attributes.chakraControl);
  const share = SPIN_CONTROL_PIVOT / (SPIN_CONTROL_PIVOT + control);
  return Math.max(1, Math.round(chakraCost(user, technique) * share));
}

/**
 * Chakra a technique costs: what it does (`worth.ts`), or more where it was written dearer,
 * never its rank; more for an unstable one; and up to a third off for the user's chakra control.
 */
export function chakraCost(
  user: Pick<Body, 'attributes'>,
  technique: Pick<CombatTechnique, 'chakraCost' | 'unstable' | 'rank'> & {
    readonly effects?: CombatTechnique['effects'];
  } & Partial<Pick<CombatTechnique, 'accuracy' | 'lethal'>>,
): number {
  const discount = clamp(user.attributes.chakraControl / 60, 0, 1 / 3);
  const worth = technique.effects ? chakraWorth({ ...technique, effects: technique.effects }) : 0;
  const base = Math.max(technique.chakraCost, worth) * unstableCostScale(technique);
  return Math.max(1, Math.round(base * (1 - discount)));
}
