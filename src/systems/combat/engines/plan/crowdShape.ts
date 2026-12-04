/**
 * What a caster remembers of having their seals broken up close (`closeQuarters.ts`), as a shape
 * only, so a fighter can hold it.
 */

/** Seals a crowder broke: the lowest chance they were broken at, and how many times. */
export interface CrowdedOut {
  readonly at: number;
  readonly times: number;
}

export interface CrowdMemory {
  /** Each crowder (by id) who broke this fighter's seals this fight; absent: none has. */
  readonly crowdedOut?: Readonly<Record<string, CrowdedOut>>;
}
