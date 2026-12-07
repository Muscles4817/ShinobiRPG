import { benchTimeout } from './minds';
import { ORIGINAL_FOE_KIT } from '@/content/packs/original/bestiaryKit';
import { ORIGINAL_NATURE_KIT, ORIGINAL_VILLAGES } from '@/content/packs/original/shinobiVillages';
import { foreignShinobi } from '@/content/shared/foreignShinobi';
import { ctx } from '@/test/gameFixtures';

import type { FoeCast } from './bestiaryFights';

/**
 * The foreign shinobi bench's foes: every village's squads and missing-nin, composed from
 * templates (`shared/foreignShinobi`), so a template tuned wrong is wrong for every village at
 * once. Its two halves (`foreignBench*.test.ts`) run side by side.
 */

export const FOREIGN_SHINOBI: FoeCast = {
  foes: foreignShinobi(ORIGINAL_VILLAGES, {
    kit: ORIGINAL_FOE_KIT,
    natures: ORIGINAL_NATURE_KIT,
  }).map((e) => ctx.content.enemies.require(e.id)),
  /** Fewer seeds than the bestiary's: ninety foes, and each template is met three times. */
  seeds: 10,
  /** Thousands of fights take a while on a slow runner. */
  timeoutMs: benchTimeout(30_000),
};
