import type { Card } from './cards';
import { fighterModel } from './fighterModel';
import type { PlanFighter } from './state';

type JutsuCard = Extract<Card, { kind: 'jutsu' }>;

/**
 * A fighter's finisher among the cards on offer: the first of their model's finishers (their
 * wounding attacks, ranked by what each does against an equal, `fighterModel.ts`) that is among
 * them. One ranking, read by the blow a dazed foe takes (`choose.ts`) and by the chakra a paced
 * fighter keeps back (`pacing.ts`), so the finisher they save for is the one they finish with.
 */
export function finisherAmong(self: PlanFighter, cards: readonly Card[]): JutsuCard | null {
  const offered = cards.filter((c): c is JutsuCard => c.kind === 'jutsu');
  for (const id of fighterModel(self).finishers) {
    const card = offered.find((c) => c.technique.id === id);
    if (card) return card;
  }
  return null;
}
