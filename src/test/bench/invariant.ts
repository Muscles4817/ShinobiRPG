/**
 * How a bench check reports a broken invariant (`storyCheck.ts`, `behaviourCheck.ts`,
 * `honesty.ts`): which kind it was, what broke, and the evidence, thrown so the bout stops there.
 */
export function invariantBroken(kind: string, what: string, detail: unknown): never {
  throw new Error(`${kind} invariant broken: ${what}\n${JSON.stringify(detail, null, 1)}`);
}
