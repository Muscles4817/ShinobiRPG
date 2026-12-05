import { contextForPack } from '@/game/context';
import { readingOf, tagsOf } from '@/systems/combat';
import type { Delivery } from '@/systems/techniques';

/**
 * How a technique reaches is read from its words where nothing was written (`rules/tags`), and
 * words mislead: a palm that "rings" like a bell is no sound, a "shadow clone" casts no shadow to
 * bind by, a limb dead "for a breath" was never breathed on. Where the words mislead, the
 * technique says how it reaches in its written `tags`. These hold the readings that misled to it.
 */

/** Ways of reaching a bare body or a blade never has: they come from words alone by mistake. */
const NOT_A_BODY: ReadonlySet<Delivery> = new Set([
  'sound',
  'eye-contact',
  'gas',
  'breath',
  'along-ground',
  'from-above',
  'burst',
  'senses',
  'placed',
]);

const PACKS = ['naruto', 'original'] as const;

function techniques(pack: string) {
  return contextForPack(pack)!.content.techniques.all;
}

describe('techniques reach as they do, not as their words seem to say', () => {
  it.each(PACKS)('%s: a body art reaches as a body does unless it says otherwise', (pack) => {
    const misread = techniques(pack).filter((t) => {
      if (t.discipline !== 'taijutsu' && t.discipline !== 'kenjutsu') return false;
      const reading = readingOf(t);
      return t.tags?.delivery === undefined && NOT_A_BODY.has(reading.tags.delivery[0]!);
    });
    expect(misread.map((t) => `${t.id}: ${tagsOf(t).delivery.join(', ')}`)).toEqual([]);
  });

  it.each(PACKS)('%s: a shadow clone is a body, never a shadow cast on the ground', (pack) => {
    const misread = techniques(pack).filter(
      (t) =>
        /shadow clones?/i.test(`${t.name}. ${t.description}`) &&
        tagsOf(t).delivery.includes('along-ground'),
    );
    expect(misread.map((t) => t.id)).toEqual([]);
  });

  it('reads the misreads the way they were settled', () => {
    const original = techniques('original');
    const naruto = techniques('naruto');
    const delivery = (all: typeof original, id: string) =>
      tagsOf(all.find((t) => t.id === id)!).delivery;
    expect(delivery(original, 'temple-bell-palm')).toEqual(['strike']);
    expect(delivery(original, 'ten-thousand-wicks')).toEqual(['senses']);
    expect(delivery(naruto, 'mirage-crow')).toEqual(['senses']);
    expect(delivery(naruto, 'uzumaki-combo')).toEqual(['strike']);
    expect(delivery(naruto, 'pressure-point-strike')).toEqual(['strike']);
    expect(delivery(naruto, 'toad-flatness-shadow')).toEqual(['along-ground']);
  });
});
