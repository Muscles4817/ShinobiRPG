import { contextForPack } from '@/game/context';
import { readingOf } from '@/systems/combat';
import { readDelivery } from '@/systems/combat/rules/tags/delivery';
import { isThrownSteel } from '@/systems/combat/rules/throws';
import type { TechniqueDef } from '@/systems/techniques';

/**
 * Temporary, for the pin (`docs/design/delivery-tags-plan.md`, step 3): every technique whose
 * delivery the reader settled from its words or guessed from its art now has that reading written
 * on it, and nothing reads or fights differently for it. Goes with the old reader in step 4.
 */

/** Written by hand before the pin. */
const WRITTEN_BEFORE: ReadonlySet<string> = new Set([
  'adamantine-strength-whirlwind',
  'all-directions-shuriken',
  'almighty-push',
  'arhat-fist',
  'ash-stone-seal',
  'baying-howl',
  'bell-rope-charge',
  'big-ball-serial-zone-spheres',
  'blast-ring',
  'bubble-cage',
  'bubbles-technique',
  'bucket-line-flurry',
  'c2-clay-dragon',
  'cat-claws',
  'cedar-root-trip',
  'chain-detonation',
  'cherry-blossom-impact',
  'clone-body-blow',
  'clone-great-explosion',
  'coercion-sharingan',
  'doki-crushing-blow',
  'doorstep-jab',
  'dragon-flame-release-song',
  'drawbridge-haul',
  'drowning-water-blob',
  'dust-glass-squall',
  'dust-iron-maul',
  'dynamic-entry',
  'ear-clap',
  'earth-shadow-clone',
  'eight-tails-beast-ball',
  'eight-trigrams-rotation',
  'evil-sealing-method',
  'exploding-flame-formation',
  'explosive-tag-trap',
  'extreme-decapitating-airwaves',
  'false-death-needle',
  'false-surroundings',
  'fang-wolf-fang',
  'festival-drum',
  'festival-pyre',
  'finger-bone-bullets',
  'firecracker-string',
  'five-release-great-combo',
  'flash-seal',
  'flash-tag',
  'flicker-at-the-wick',
  'flower-fruit-mountain',
  'flowering-tree-world',
  'fog-lure',
  'four-pillar-bind',
  'fox-fire-lure',
  'front-lotus',
  'great-ash-mandala',
  'great-fireball',
  'great-forest-technique',
  'great-sickle-weasel',
  'guiding-light',
  'harem-technique',
  'harpoon-throw',
  'headhunter',
  'heavenly-foot-of-pain',
  'heavenly-punishment',
  'hibana-spark',
  'hidden-needle-launcher',
  'hidden-shadow-snake-hands',
  'ink-in-the-eyes',
  'iron-mountain-leaning',
  'iron-sand-assault',
  'iron-sand-world-method',
  'jellyfish-senbon',
  'kiln-mouth',
  'lantern-procession',
  'lantern-question',
  'lantern-scatter',
  'lantern-wind-flurry',
  'last-moth',
  'leaf-drop',
  'leaf-hurricane',
  'leaf-strong-whirlwind',
  'liger-bomb',
  'lightning-blade',
  'lightning-clone',
  'many-snake-hands',
  'mass-tag-detonation',
  'mirage-crow',
  'moonlight-kick',
  'moth-dance',
  'moth-needle',
  'mountains-weight',
  'naruto-region-combo',
  'one-blow-body',
  'paralysis-tag',
  'peregrine-falcon-drop',
  'piston-fist',
  'planetary-devastation',
  'prepared-needle-shot',
  'pressure-point-strike',
  'rasengan',
  'reed-whistle',
  'ring-of-coals',
  'rising-gale',
  'river-turning-throw',
  'rock-avalanche',
  'rock-fist',
  'roof-runner-flurry',
  'sand-binding-prison',
  'sand-breath',
  'sand-burial',
  'sand-coffin',
  'scorch-orbs',
  'senbon-needles',
  'shadow-gathering',
  'shadow-possession',
  'shadow-senbon',
  'shadow-shuriken',
  'shimenawa-rope-across-the-path',
  'shrine-guardians',
  'shuriken-jutsu',
  'shuriken-shadow-clone',
  'sixty-four-palms',
  'sky-splitter',
  'smothering-binding',
  'snapping-sparks',
  'snare-ward',
  'spider-web-flower',
  'spiked-human-bullet-tank',
  'spring-tide',
  'static-palm',
  'stone-fist',
  'stone-knuckle',
  'striking-shadow-snakes',
  'string-light-formation',
  'successive-sand-drizzle',
  'super-fang-wolf-fang',
  'super-open-hand-slap',
  'super-ultra-big-ball-rasengan',
  'temple-bell-palm',
  'ten-thousand-wicks',
  'tenketsu-needle',
  'thousand-lantern-shades',
  'thousand-water-needles',
  'thunderclap-strike',
  'toad-flatness-shadow',
  'tokaku-returning-night',
  'tsukuyomi',
  'twin-knuckle',
  'ultra-many-serial-spheres',
  'universal-pull',
  'unrivalled-strength',
  'uzumaki-combo',
  'uzumaki-formation',
  'vacuum-wave',
  'water-gun',
  'water-severing-wave',
  'water-trumpet',
  'white-flame-heel',
  'wind-blade-flurry',
  'wind-cutter',
  'wood-cutting',
  'wood-release-deep-forest',
  'wood-spikes-ring',
]);

/** The technique as it was before the pin: no delivery written. */
function unpinned(t: TechniqueDef): TechniqueDef {
  if (!t.tags?.delivery) return t;
  const { delivery: _pinned, ...rest } = t.tags;
  return { ...t, tags: rest };
}

describe.each(['naruto', 'original'])('%s: the pinned deliveries', (pack) => {
  const all = contextForPack(pack)!.content.techniques.all;

  it('are written on every technique the structure does not settle', () => {
    const unwritten = all.filter((t) => !t.tags?.delivery && !readingOf(t).sure);
    expect(unwritten.map((t) => t.id)).toEqual([]);
  });

  it('match the old reading, and thrown steel is unchanged', () => {
    const moved = all
      .filter((t) => !WRITTEN_BEFORE.has(t.id))
      .filter((t) => {
        const before = unpinned(t);
        const read = readDelivery(before).value;
        const delivery = readingOf(t).tags.delivery;
        const same = delivery.length === 1 && delivery[0] === read;
        return !same || isThrownSteel(t) !== isThrownSteel(before);
      });
    expect(moved.map((t) => t.id)).toEqual([]);
  });
});
