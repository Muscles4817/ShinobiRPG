/** The exam slice's steps of the save migrations (see `migrations.ts`). */

type RawState = Record<string, unknown>;

function asRecord(value: unknown): RawState {
  return typeof value === 'object' && value !== null ? (value as RawState) : {};
}

/**
 * v23 → v24: promotion exams arrive. Nobody is sitting one or waiting on a ceremony. The senior
 * record (B-rank and harder jobs, for a jōnin's nomination) starts at zero: jobs done as a genin
 * before it existed were never counted, and a genin is years from a jōnin's record anyway.
 */
export function v23ToV24(state: RawState): RawState {
  const standing = asRecord(state.standing);
  return {
    ...state,
    standing: { ...standing, seniorMissionsCompleted: 0 },
    exams: { run: null, lastSatDay: null, ceremony: null },
  };
}

/**
 * v76 → v77: your sensei remembers the exams your team was held back from. A save from before
 * remembers none: a sensei who keeps a team together waits one more sitting before relenting.
 */
export function v76ToV77(state: RawState): RawState {
  return { ...state, exams: { heldBack: 0, ...asRecord(state.exams) } };
}
