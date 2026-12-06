import type { TechniqueDef } from '@/systems/techniques';

import { CAST_ARMOUR } from './armour';
import { FINISHERS } from './finishers';
import { FUUINJUTSU } from './fuuinjutsu';
import { FUUINJUTSU_VARIANTS } from './fuuinjutsuVariants';
import { GENJUTSU } from './genjutsu';
import { GENJUTSU_VARIANTS } from './genjutsuVariants';
import { KENJUTSU } from './kenjutsu';
import { KENJUTSU_VARIANTS } from './kenjutsuVariants';
import { ELEMENTAL_NINJUTSU } from './elements';
import { WIND_LIGHTNING_VARIANTS } from './windLightningVariants';
import { ELEMENT_VARIANTS } from './elementVariants';
import { NINJUTSU } from './ninjutsu';
import { SCHOOL_TECHNIQUES } from './schools';
import { SEALED_ARCHIVE } from './sealedArchive';
import { SEVEN_WICKS } from './sevenWicks';
import { TAIJUTSU } from './taijutsu';
import { TAIJUTSU_VARIANTS } from './taijutsuVariants';
import { LANTERN_TECHNIQUES } from './lantern';

/**
 * The general techniques of the setting, one file per art, E to S. Clan, sensei, roster and
 * combination techniques live beside the pack's people.
 */
export const TECHNIQUES: readonly TechniqueDef[] = [
  ...TAIJUTSU,
  ...TAIJUTSU_VARIANTS,
  ...NINJUTSU,
  ...ELEMENTAL_NINJUTSU,
  ...ELEMENT_VARIANTS,
  ...WIND_LIGHTNING_VARIANTS,
  ...GENJUTSU,
  ...GENJUTSU_VARIANTS,
  ...KENJUTSU,
  ...KENJUTSU_VARIANTS,
  ...FUUINJUTSU,
  ...FUUINJUTSU_VARIANTS,
  ...SCHOOL_TECHNIQUES,
  ...SEVEN_WICKS,
  ...FINISHERS,
  ...SEALED_ARCHIVE,
  ...CAST_ARMOUR,
  ...LANTERN_TECHNIQUES,
];
