import type { Decision } from '@/systems/combat';

/**
 * The decision log's invariant (`whyShape.ts`): every choice a traced fight makes says what it
 * weighed, never nothing. Checked in every fight the benches trace (`tracedSkirmish`), so it
 * holds across everything they already play, at no extra fights.
 */
export function assertReasoned(decisions: readonly Decision[]): void {
  const bare = decisions.find((d) => d.reasons.length === 0);
  if (bare) {
    throw new Error(`A decision with no reasons: ${JSON.stringify(bare)}`);
  }
}
