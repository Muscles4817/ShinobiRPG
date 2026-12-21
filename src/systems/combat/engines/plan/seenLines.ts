import type { NarrationCause } from '../../storyContract';
import { claimed, type Claimed } from './claims';
import type { Bank } from './fresh';

/**
 * A technique slipped with no Dodge ready, told by why (`causes.ts` works the cause out first):
 * a line that says they read it is told only when the read decided it, one that says they were
 * quicker only when speed did, and so on. Each bank keeps a plain line that claims no cause, for
 * a cause none of the others says. An illusion isn't dodged but seen through, so it has its own.
 */

const because = (text: string, ...cause: NarrationCause[]): Claimed => claimed(text, { cause });

/** Causes that are a read of the attack: eyes, wits or a habit seen before. */
const READ: readonly NarrationCause[] = ['read-it', 'foresaw', 'familiar', 'ready-for-it'];

export const SEEN: Bank = {
  id: 'seen',
  lines: [
    '{a.poss} {what} misses {t}.',
    because('{t} see{t.s} {a.poss} {what} coming, and it misses.', ...READ),
    because('{t} read{t.s} the first sign of {a.poss} {what} and {t.is} clear of it.', ...READ),
    claimed('{t} {t.was} waiting for exactly that, and {a.poss} {what} finds nothing.', {
      cause: ['read-it', 'ready-for-it'],
      pointsBack: true,
    }),
    because('{t.poss} eyes are a step ahead of {a.poss} {what}, and it finds nothing.', 'foresaw'),
    because('{t} {t.has} seen {a.poss} {what} too often now, and it misses.', 'familiar'),
    because('{t} {t.is} simply quicker than {a.poss} {what}.', 'quicker'),
    because('{a.poss} {what} is too slow to catch {t}.', 'quicker'),
    because(
      '{t} keep{t.s} moving, and {a.poss} {what} finds only the ground behind {t.them}.',
      'evading',
      'dodge-ready',
    ),
    because('{a.poss} {what} goes wide of {t}.', 'wild'),
    because('{a} can’t see well enough to aim, and {a.poss} {what} misses {t}.', 'blinded'),
    because('{a.poss} {what} finds too little of {t} to hit.', 'small-target'),
    because('{t} {t.is} only at the edge of {a.poss} {what}, and it washes past.', 'at-the-edge'),
    because('{a.poss} {what} misses {t} by a hair.', 'slipped'),
  ],
};

export const SEEN_THROUGH: Bank = {
  id: 'seen-through',
  lines: [
    '{a.poss} {what} never takes hold of {t}.',
    because(
      '{t} see{t.s} through {a.poss} {what}, and it never takes hold.',
      'saw-through',
      ...READ,
    ),
    because(
      '{t} catch{t.es} the first sign of {a.poss} {what} and shake{t.s} it off before it settles.',
      'saw-through',
      ...READ,
    ),
    because('{t} {t.was} braced for an illusion, and {a.poss} {what} slides off.', 'ready-for-it'),
    because('{t} {t.is} too quick for {a.poss} {what} to settle on.', 'quicker'),
  ],
};
