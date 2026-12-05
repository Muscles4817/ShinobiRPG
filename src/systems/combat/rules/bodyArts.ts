import type { CombatTechnique } from '../contract';

/**
 * The arts worked by the body (and the weapon in its hand), not moulded: their moves cost breath
 * (`breath.ts`), and steel is thrown by hand only in them (`throws.ts`). Kept apart from the
 * rules that read them, so the readings of a technique (`tags/`) can ask too.
 */
export const BODY_ARTS = ['taijutsu', 'kenjutsu'] as const;
export type BodyArt = (typeof BODY_ARTS)[number];

/** Whether an art is one the body works (taijutsu, or kenjutsu's weapon forms). */
export function isBodyArt(art: string): art is BodyArt {
  return (BODY_ARTS as readonly string[]).includes(art);
}

type Plain = Pick<CombatTechnique, 'discipline'> &
  Partial<Pick<CombatTechnique, 'element' | 'moulded'>>;

/** A technique of a body art with nothing moulded into it: no element, no chakra worked in. */
export function plainBodyArt<T extends Plain>(t: T): t is T & { readonly discipline: BodyArt } {
  return isBodyArt(t.discipline) && t.moulded !== true && t.element === undefined;
}
