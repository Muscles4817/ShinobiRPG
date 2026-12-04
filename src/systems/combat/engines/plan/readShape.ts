import type { RangeBand } from '../../contract';

/**
 * What fighters give away to each other as a fight goes on (`reads.ts`), as a shape only, so the
 * fight state and the mind (`mind/`) can both hold it.
 */

/** Kinds of attack, as an opponent sizes them up (`reads.ts`). */
export type AttackStyle = 'blow' | 'flurry' | 'break' | 'sure' | 'illusion' | 'jutsu';

/**
 * A defence as an opponent sees it react: a spin (a substitution that `spins`, Palm Rotation) is
 * its own kind, since it turns aside every hit it meets where a plain swap escapes one a round.
 */
export const DEFENCE_KINDS = ['guard', 'dodge', 'counter', 'swap', 'spin'] as const;
export type DefenceKind = (typeof DEFENCE_KINDS)[number];

/**
 * How a defence kept ready has fared: the attacks it met, and the share of their harm it stopped,
 * summed (a swap or spin out of one, or a Dodge slipping it, stops all of it; a Guard what it
 * kept out; one that got through, none). One measure for every kind, so records compare.
 */
export interface Fared {
  readonly met: number;
  readonly stopped: number;
}

/** How each defence has fared, by distance and kind. */
export type FaredBook = Readonly<
  Partial<Record<RangeBand, Readonly<Partial<Record<DefenceKind, Fared>>>>>
>;

/** What a fighter has given away this fight: their defence at each distance, the attacks they throw. */
export interface Read {
  readonly defences: Partial<Record<RangeBand, DefenceKind>>;
  readonly attacks: Partial<Record<AttackStyle, number>>;
  /** How each defence they kept has fared at each distance (`noteFared`); absent: untested. */
  readonly fared?: FaredBook;
}

/** Everyone's read, by fighter id: what their opponents have seen of them. */
export type Reads = Readonly<Record<string, Read>>;
