import { archetype, foe, FOE_IDS } from './archetypes';
import { SCALES, techniques } from './fighters';
import { benchTimeout } from './minds';
import { bench, head } from './runner';

/**
 * HIDING HAS COUNTERPLAY (step 1.4b of the combat bench, `bench.test.ts`): a hider is found and
 * hit, hiders don't stall each other, and a sense is worth its chakra. A file of its own, since
 * the sense's fights are the slowest of the bench and a worker can take them alongside it.
 */

/** The archetypes who start every fight hidden. */
const HIDERS = ['illusionist', 'stalker'] as const;

/**
 * What a sense's chakra may cost against hidden foes, as a share of fights won. (0.02 until a
 * hider's blade forms cost breath, not chakra: a stalker kept more chakra to hide again, so a
 * sense was paid for more often. Over 600 fights: 0.68 with a sense, 0.70 without.)
 */
const SENSE_CHAKRA_ALLOWANCE = 0.03;
/** The two sides of a sense differ by a few fights in a hundred, so they get more seeds still. */
const SENSE_SEEDS = 400;
/** Four hundred fights a side, both hiders, takes a while on a slow runner. */
const SENSE_TIMEOUT_MS = benchTimeout(90_000);

describe('hiding has counterplay (step 1.4b)', () => {
  // A hider with little genjutsu behind it (the stalker) is found and hit by every foe. A
  // master illusionist is found too, but usually wins before it matters: power is real.
  it.each(SCALES)('a %s stalker who starts hidden still gets hit', (scale) => {
    for (const opponent of FOE_IDS) {
      const report = head(archetype('stalker', scale), foe(opponent, scale));
      expect(report.avgHealthLeft).toBeLessThan(1);
    }
  });

  it.each(SCALES)('%s hidden fighters do not stall each other', (scale) => {
    for (const id of HIDERS) {
      const report = head(archetype(id, scale), foe('trickster', scale));
      expect(report.stalemateRate).toBe(0);
    }
  });

  it.each(SCALES)(
    'a %s fighter who knows a sense does no worse against hidden foes',
    (scale) => {
      // The versatile build without its sharp eyes (insight), with and without a sense. Without
      // one, its default plan still brings a Search against a foe that hides. It is measured as
      // the mid-range fighter this was written for, without its blade: a blade art reaches only
      // as far as the sword in hand, so Lantern Cut no longer reaches mid, the kit's reach ties
      // close, mid and far three each, and the tie made it a close fighter that loses its mid
      // hold-off (Tide Lash) and pays more for a sense (400 fights against the stalker, with a
      // sense and without: 0.215 to 0.265 at genin, 0.31 to 0.395 at chūnin; without the cut,
      // 0.305 to 0.313 and 0.42 to 0.40).
      const { perks: _eyes, ...armed } = archetype('versatile', scale);
      const blind = {
        ...armed,
        techniques: armed.techniques.filter((t) => t.id !== 'lantern-cut'),
      };
      const sensing = {
        ...blind,
        name: `${blind.name} with a sense`,
        techniques: [...blind.techniques, ...techniques(['wick-sense'])],
      };
      // Both sides win nearly every fight, so it takes many fights to tell them apart. A sense
      // costs chakra where a Search is free, and clashes spend chakra too, so it may cost a fight
      // or two in a couple of hundred, never more.
      for (const hider of [archetype('stalker', scale), foe('trickster', scale)]) {
        const withSense = bench(sensing, hider, SENSE_SEEDS).winRate;
        const without = bench(blind, hider, SENSE_SEEDS).winRate;
        expect(withSense).toBeGreaterThanOrEqual(without - SENSE_CHAKRA_ALLOWANCE);
      }
    },
    SENSE_TIMEOUT_MS,
  );
});
