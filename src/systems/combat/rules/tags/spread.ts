import type { AreaSize, EffectOf, Spread } from '@/systems/techniques';

import { isHarmful } from '../verbs';
import { tagsOf } from './tags';

type Tech = Parameters<typeof tagsOf>[0];

/** An area's spread by the ground it covers. */
const AREA_SPREAD: Readonly<Record<AreaSize, Spread>> = {
  small: 'splash',
  wide: 'area',
  vast: 'vast',
};

/**
 * The spread a technique reads as from what it does, the rule every pack's declared spread was
 * first judged by (`docs/design/engagement-groups-plan.md`, stage 4): a vast area is vast, a wide
 * one an area, a small one a splash; a burst out from its user is an area; a volley, a scatter or
 * a zone is a splash; anything else, and anything that harms no one, single. A technique made
 * where no one declares one (the editor's, a built puppet's unsealing) reads as this.
 */
export function readSpread(t: Tech): Spread {
  const area = t.effects.find((e): e is EffectOf<'area'> => e.verb === 'area');
  if (area) return AREA_SPREAD[area.size ?? 'small'];
  if (!isHarmful(t)) return 'single';
  const { shape } = tagsOf(t);
  if (shape === 'burst') return 'area';
  return shape === 'spread' || shape === 'zone' ? 'splash' : 'single';
}
