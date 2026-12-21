/**
 * A fighter's fight-long state changed, everyone else's kept: the one list of what may be. Typed by
 * shape, so `state.ts` can re-export it without importing back (as `say`, `toldPools.ts`).
 */
export function patch<F extends { readonly id: string }>(
  fighters: readonly F[],
  id: string,
  change: Partial<
    Pick<
      F,
      (
        | 'chakra'
        | 'stunned'
        | 'sealed'
        | 'loadout'
        | 'reactions'
        | 'keepAt'
        | 'holdOff'
        | 'movedAt'
        | 'streak'
        | 'hidden'
        | 'confused'
        | 'concealment'
        | 'exposure'
        | 'perks'
        | 'openUntil'
        | 'steadyUntil'
        | 'trumpsUsed'
        | 'substituteSpent'
        | 'sheltering'
        | 'stance'
        | 'joined'
        | 'used'
        | 'chakraSpent'
        | 'clones'
        | 'blows'
        | 'footwork'
        | 'secondWindSpent'
        | 'fellAt'
        | 'breath'
        | 'committed'
        | 'gathering'
        | 'threadsSlipped'
        | 'threadsCut'
        | 'rethreading'
        | 'meditating'
        | 'veiled'
        | 'revealed'
        | 'crowdedOut'
      ) &
        keyof F
    >
  >,
): F[] {
  return fighters.map((f) => (f.id === id ? { ...f, ...change } : f));
}
