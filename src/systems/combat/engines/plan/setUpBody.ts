import type { Body } from '../../rules/body';
import { sizedBody } from './sizing';

/**
 * The body as the fight set it up, before anything in it changed: the stats an empower, a shroud
 * or a sap moves, the gifts a Sense adds and the health a body was made with. What a fighter is
 * (`fighterModel.ts`) is read from this, so it never changes while the fight changes them.
 */
export type SetUpBody = Pick<Body, 'attributes' | 'perks' | 'maxHealth'>;

export interface SetUpMemory {
  /** The body as the fight set it up; absent in fights saved before: as it is now. */
  readonly setUp?: SetUpBody;
}

/** A body as it comes into the fight: sized (`sizing.ts`), and kept as it was set up. */
export function asSetUp<B extends Body>(body: B): B & SetUpMemory {
  const sized = sizedBody(body);
  const { attributes, perks, maxHealth } = sized;
  return { ...sized, setUp: { attributes, perks, maxHealth } };
}
