import type { CombatTechnique } from '../../contract';
import { chakraWorth } from '../../rules/worth';
import type { Card } from './cards';

type JutsuCard = Extract<Card, { kind: 'jutsu' }>;

/**
 * The techniques on offer that pass a test, strongest first: by what each does (`chakraWorth`)
 * unless the caller measures otherwise (how hard it hits, `harmPower`). Each is measured once,
 * and equals keep the order they were offered in.
 */
export function strongest(
  pool: readonly Card[],
  test: (t: CombatTechnique) => boolean = () => true,
  by: (t: CombatTechnique) => number = chakraWorth,
): JutsuCard[] {
  return pool
    .flatMap((card) =>
      card.kind === 'jutsu' && test(card.technique) ? [{ card, score: by(card.technique) }] : [],
    )
    .sort((a, b) => b.score - a.score)
    .map(({ card }) => card);
}
