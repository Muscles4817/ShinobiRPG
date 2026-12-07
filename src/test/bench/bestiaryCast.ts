import { benchTimeout } from './minds';
import { ORIGINAL_FOE_KIT } from '@/content/packs/original/bestiaryKit';
import { bestiary } from '@/content/shared/bestiary';
import { ctx } from '@/test/gameFixtures';

import type { FoeCast } from './bestiaryFights';

/**
 * THE BESTIARY BENCH
 *
 * The shared bestiary is written before any job sends you after it, so nothing else would
 * notice a foe tuned wrong. Each one fights every bench archetype at the career scale its
 * danger means, and must be a fight there: beaten often, never a formality for every style.
 * A deadly or elite foe must also be too much for fighters a scale below, so its danger means
 * something. (Measured when the bestiary was written: the old foes of each danger sit inside
 * these bands, the samurai had to come down two steps to join them.) Its two halves
 * (`bestiary*.test.ts`) run side by side.
 */
export const BESTIARY: FoeCast = {
  foes: bestiary(ORIGINAL_FOE_KIT).map((e) => ctx.content.enemies.require(e.id)),
  seeds: 20,
  /** A few thousand fights take a while on a slow runner. */
  timeoutMs: benchTimeout(30_000),
};
