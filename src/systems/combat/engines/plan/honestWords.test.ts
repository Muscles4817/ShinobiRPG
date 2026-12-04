import type { CombatTechnique } from '../../contract';
import { toldFrom } from '../../rules/narration';
import { tagsOf } from '../../rules/tags';
import type { LowPool } from '../../storyContract';
import { castLine } from './castVoice';
import { knowing, type Moment } from './fresh';
import { hitLine } from './hitVoice';
import { confusedLine } from './sceneVoice';
import { missLine, missWhy, seenLine } from './voice';

/**
 * Words that say only what is true (`claims.ts`): each case here was a line the fight records
 * showed saying something that wasn't so.
 */

const GUY = { id: 'guy', name: 'Might Guy', grammar: 'he' } as const;
const NEJI = { id: 'neji', name: 'Neji', grammar: 'he' } as const;
const SAKURA = { id: 'sakura', name: 'Sakura', grammar: 'she' } as const;
const TENTEN = { id: 'tenten', name: 'Tenten', grammar: 'she' } as const;

/** Moments of every kind: near the end (hurt or dry), at the opening, in a rival's spar. */
function moments(low: Readonly<Record<string, readonly LowPool[]>>): Moment[] {
  return Array.from({ length: 150 }, (_, i) => ({
    key: `${i}:${i * 7}:x`,
    recent: [],
    tags: i % 2 === 0 ? ['hurt', 'dry', 'opening', 'rival'] : ['dry', 'hurt'],
    facts: { low, second: false, down: [] },
  }));
}

const text = (line: string) => toldFrom(line).text;

const shuriken: CombatTechnique = {
  id: 'shuriken-jutsu',
  name: 'Shuriken Jutsu',
  discipline: 'taijutsu',
  reach: ['mid', 'far'],
  effects: [{ verb: 'damage', power: 8 }],
  chakraCost: 3,
};

const lionCombo: CombatTechnique = {
  id: 'lion-combo',
  name: 'Lion Combo',
  discipline: 'taijutsu',
  effects: [{ verb: 'damage', power: 20 }],
  chakraCost: 0,
};

describe('words that say only what is true', () => {
  it('never tells a thrown technique as a rush forward, whatever its art', () => {
    expect(tagsOf(shuriken).delivery[0]).toBe('thrown');
    const lines = moments({}).map((m) => text(castLine(m, NEJI, shuriken, 'chakra')));
    expect(lines.some((l) => /explodes forward|goes in with|launches into/.test(l))).toBe(false);
    expect(lines.some((l) => /fly|in the air|spinning/.test(l))).toBe(true);
  });

  it('says chakra is scraped together only when chakra is low and the move is paid in it', () => {
    const scrapes = (low: readonly LowPool[], pays: 'chakra' | 'breath') =>
      moments({ guy: low }).some((m) =>
        text(castLine(m, GUY, lionCombo, pays)).includes('what chakra'),
      );
    // Hurt, with chakra to spare: hurt words, never chakra ones.
    expect(scrapes(['health'], 'chakra')).toBe(false);
    // Low on chakra, but the move costs breath.
    expect(scrapes(['chakra'], 'breath')).toBe(false);
    expect(scrapes(['chakra'], 'chakra')).toBe(true);
  });

  it('calls a hit clean only when no guard met it', () => {
    const guarded = moments({}).map((m) =>
      text(
        hitLine(m, {
          attacker: SAKURA,
          target: NEJI,
          blow: { what: 'strike', kind: 'blow', physical: true },
          damage: 12,
          maxHealth: 100,
          guarded: true,
          smashed: false,
          dodgeTried: false,
        }),
      ),
    );
    expect(guarded.some((l) => /cleanly|properly set/.test(l))).toBe(false);
  });

  it('tells a slip by its cause: speed is never "waiting for exactly that"', () => {
    const slip = { target: GUY, attacker: NEJI, what: 'Eight Trigrams' };
    const quicker = moments({}).map((m) => toldFrom(seenLine(m, slip, false, 'quicker')));
    expect(quicker.some((l) => /waiting for exactly that|sees .* coming/.test(l.text))).toBe(false);
    for (const line of quicker) {
      const cause = line.claims?.cause;
      if (cause) expect(cause).toContain('quicker');
    }
    // A Dodge is told as eyes that foresaw it only when they did.
    expect(missWhy('dodge-ready', true)).toBe('dodged');
    expect(missWhy('foresaw', true)).toBe('foreseen');
    const dodged = moments({}).map((m) => text(missLine(m, 'dodged', slip, null)));
    expect(dodged.some((l) => /before it comes|eyes see/.test(l))).toBe(false);
  });

  it('says the illusion rode the hit, and whose it was', () => {
    for (const m of moments({})) {
      const line = toldFrom(confusedLine(knowing(m, {}), TENTEN, SAKURA));
      expect(line.named).toContain('sakura');
      expect(line.text).toMatch(/Sakura’s illusion|blow/);
      expect(line.claims?.cause).toEqual(['carried-illusion']);
    }
  });
});
