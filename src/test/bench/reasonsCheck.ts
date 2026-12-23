import { READY_KINDS, RETHINK_WHY, type Decision, type Reason } from '@/systems/combat';

/**
 * The decision log's invariant (`whyShape.ts`): every choice a traced fight makes says what it
 * weighed, of the kinds its way of choosing implies. A plan's pick says what its slots did, a
 * thinker's what its look found and the rule beneath it, a cast weighed against a crowder what it
 * weighed, a defence or hold-off rethought between rounds its scores; anything else at least its rule.
 * Checked in every fight the benches trace (`tracedSkirmish`), so it holds across everything they
 * already play, at no extra fights.
 */

type Kind = Reason['k'];

/** The kinds of reason a decision must carry, by how it was made. */
export function kindsNeeded(d: Decision): readonly Kind[] {
  if (d.phase === 'between') return READY_KINDS.filter((k) => RETHINK_WHY[k] === d.why);
  if (d.why === 'planned' || d.why === 'plan-step') return ['rule', 'planner', 'slots'];
  if (d.why === 'crowded') return ['crowd'];
  return d.source === 'plan' ? ['slots'] : [];
}

/** The first decision missing a reason it must carry, or carrying none, if any. */
export function unreasoned(decisions: readonly Decision[]): Decision | undefined {
  return decisions.find((d) => {
    const has = new Set(d.reasons.map((r) => r.k));
    return d.reasons.length === 0 || kindsNeeded(d).some((k) => !has.has(k));
  });
}

export function assertReasoned(decisions: readonly Decision[]): void {
  const bare = unreasoned(decisions);
  if (bare) throw new Error(`A decision without the reasons it needs: ${JSON.stringify(bare)}`);
}
