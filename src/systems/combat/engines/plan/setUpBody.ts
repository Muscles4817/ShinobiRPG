import type { Body } from '../../rules/body';
import { sizedBody } from './sizing';

/**
 * The body as the fight set it up, before anything in it changed: the stats an empower, a shroud
 * or a sap moves and the gifts a Sense adds. What a fighter is (`fighterModel.ts`) is read from
 * this, so it never changes while the fight changes them. Their whole health is set once, as the
 * body is sized, and nothing changes it after (a body grown by Expansion is sized as it stands,
 * `rules/size.ts`, never by its health).
 */
export type SetUpBody = Pick<Body, 'attributes' | 'perks'>;

export interface SetUpMemory {
  /** The body as the fight set it up (a fight saved before it is given it as it stood, `withSetUps`). */
  readonly setUp: SetUpBody;
}

/** What of a body is kept as it was set up. */
export function setUpOf({ attributes, perks }: SetUpBody): SetUpBody {
  return { attributes, perks };
}

/** A body as it comes into the fight: sized (`sizing.ts`), and kept as it was set up. */
export function asSetUp<B extends Body>(body: B): B & SetUpMemory {
  const sized = sizedBody(body);
  return { ...sized, setUp: setUpOf(sized) };
}
