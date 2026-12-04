import type { CombatForm } from '../../contract';
import { claimed, type Claims } from './claims';
import type { SceneLines } from './fresh';

/** The attacker's health running low. */
const HURT: Claims = { low: { pool: 'health' } };

/**
 * Hits told where they land and by what: a heavy blow in a room meets a wall, in a forest a
 * trunk, on a lake the water; a spar's crushing blow is more than anyone meant; a fighter near
 * the end puts everything into one. And the verbs for what beasts, swarms and spirits hit with,
 * since a wolf's bite doesn't "hammer" and a ghost doesn't punch. Words only, never rules.
 */

/** How heavy a hit reads (`hitVoice.ts` weighs it). */
type HitWeight = 'graze' | 'solid' | 'heavy' | 'crushing';
type Verbs = Readonly<Record<HitWeight, readonly string[]>>;

/** Plain strikes by what the attacker is (a person's are `hitVoice.ts`'s blows). */
export const FORM_VERBS: Readonly<Record<Exclude<CombatForm, 'person'>, Verbs>> = {
  beast: {
    graze: ['nips', 'grazes', 'snaps at'],
    solid: ['catches', 'sinks into', 'tears at'],
    heavy: ['tears into', 'rips into', 'savages'],
    crushing: ['mauls', 'tears through', 'savages'],
  },
  swarm: {
    graze: ['pricks', 'nips', 'finds'],
    solid: ['stings', 'burns', 'finds'],
    heavy: ['burns into', 'sinks into', 'covers'],
    crushing: ['smothers', 'engulfs', 'floods'],
  },
  spirit: {
    graze: ['brushes', 'grazes', 'chills'],
    solid: ['chills', 'grips', 'numbs'],
    heavy: ['sinks into', 'freezes', 'closes on'],
    crushing: ['drains', 'empties', 'sinks right through'],
  },
};

/**
 * What a heavy hit does to the ground around its target. It moves no one (a hit that changes a
 * distance is a knock, told as one), so these are the ground shaking, never a body thrown.
 */
const HEAVY_GROUND: SceneLines = {
  room: [
    '{a.poss} {what} {verb} {t}{again}{guard}, and the wall behind {t.them} shudders with it.',
    '{a.poss} {what} {verb} {t}{again}{guard}, and the floorboards crack under {t.them}.',
  ],
  forest: [
    '{a.poss} {what} {verb} {t}{again}{guard}, and the trunk behind {t.them} shudders with it.',
    '{a.poss} {what} {verb} {t}{again}{guard}, and leaves come down all around {t.them}.',
  ],
  town: [
    '{a.poss} {what} {verb} {t}{again}{guard}, and a shutter behind {t.them} rattles with it.',
    '{a.poss} {what} {verb} {t}{again}{guard}, and tiles slide off the roof above {t.them}.',
  ],
  lake: [
    '{a.poss} {what} {verb} {t}{again}{guard}, and the water around {t.them} jumps.',
    '{a.poss} {what} {verb} {t}{again}{guard}, and spray goes up around {t.them}.',
  ],
  desert: [
    '{a.poss} {what} {verb} {t}{again}{guard}, and the sand around {t.them} jumps.',
    '{a.poss} {what} {verb} {t}{again}{guard}, and the dune shifts under {t.their} feet.',
  ],
};

/** Sentences around the verb, by weight, for moments that change how any hit reads. */
const HIT_MOMENTS: Readonly<Record<HitWeight, SceneLines>> = {
  graze: {
    hurt: [
      claimed(
        '{a} lash{a.es} out with the last of {a.their} strength, and the {what} only {verb} {t}{again}{guard}.',
        HURT,
      ),
    ],
    spar: ['{a.poss} {what} {verb} {t}{again}{guard}, close enough to count.'],
    late: [
      '{a.poss} {what} comes slower than it did at the start and only {verb} {t}{again}{guard}.',
    ],
  },
  solid: {
    hurt: [
      claimed(
        '{a} find{a.s} the strength from somewhere, and {a.poss} {what} {verb} {t}{again}{guard}.',
        HURT,
      ),
    ],
    teammate: [
      '{a.poss} {what} {verb} {t}{again}{guard}, through an opening {a.they} learned on the training ground with {t.them}.',
    ],
    rival: ['{a.poss} {what} {verb} {t}{again}{guard}, and {a.they} let{a.ps} {t.them} know it.'],
    opening: [
      claimed("{a.poss} {what} {verb} {t}{again}{guard} before {t.they}{t.'s} properly set.", {
        unguarded: true,
      }),
    ],
  },
  heavy: {
    hurt: [
      claimed(
        '{a} put{a.s} the last of {a.their} strength into {a.their} {what}, and it {verb} {t}{again}{guard}.',
        HURT,
      ),
    ],
    spar: ['{a.poss} {what} {verb} {t}{again}{guard}, harder than a spar calls for.'],
  },
  crushing: {
    spar: [
      '{a.poss} {what} {verb} {t}{again}{guard}, far harder than anyone means to hit in a spar.',
    ],
    late: [
      '{a} find{a.s} one more heavy blow this late in the fight, and {a.poss} {what} {verb} {t}{again}{guard}.',
    ],
  },
};

/** The same, with heavy hits thrown about by the ground. */
const BODY_HITS: Readonly<Record<HitWeight, SceneLines>> = {
  ...HIT_MOMENTS,
  heavy: { ...HEAVY_GROUND, ...HIT_MOMENTS.heavy },
  crushing: { ...HEAVY_GROUND, ...HIT_MOMENTS.crushing },
};

/**
 * The scene sentences for a hit of this weight. An illusion lands in the mind, so it throws no
 * one into a wall.
 */
export function hitScenes(weight: HitWeight, illusion: boolean): SceneLines {
  return (illusion ? HIT_MOMENTS : BODY_HITS)[weight];
}
