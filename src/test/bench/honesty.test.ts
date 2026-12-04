import type { CombatEvent, ToldEvent } from '@/systems/combat';
import type { PlanFighter, PlanState } from '@/systems/combat/engines/plan/state';

import { checkHonesty } from './honesty';

/** The honesty check on stories written by hand: it passes the true and catches the false. */

const fighter = (id: string, grammar: 'you' | 'he') =>
  ({
    id,
    grammar,
    maxHealth: 100,
    maxChakra: 100,
    attributes: { stamina: 10 },
  }) as unknown as PlanFighter;

const stand = (who: string, health: number, chakra = 100): CombatEvent => ({
  kind: 'stand',
  who,
  pools: { health, chakra },
  statuses: [],
});

function check(...lines: readonly (CombatEvent | ToldEvent)[]): () => void {
  const plan = {
    fighters: [fighter('you', 'you'), fighter('neji', 'he')],
    story: [stand('you', 100), stand('neji', 100), ...lines],
  } as unknown as PlanState;
  return () => {
    checkHonesty(plan, 0);
  };
}

const line = (extra: Partial<ToldEvent>): ToldEvent => ({
  kind: 'told',
  text: 'A line.',
  ...extra,
});

describe('the honesty check', () => {
  it('holds a clean hit to having met no guard', () => {
    const clean = { claims: { unguarded: true as const } };
    expect(check(line(clean))).not.toThrow();
    const guarded = line({ ...clean, reactions: [{ reaction: 'guarded', by: 'neji' }] });
    expect(check(guarded)).toThrow(/guarded hit came clean/);
  });

  it('holds a low pool to the pools the story has told', () => {
    const low = line({ claims: { low: { pool: 'chakra', who: 'neji' } } });
    expect(check(low)).toThrow(/low on chakra/);
    const spent: CombatEvent = { kind: 'pools', who: 'neji', to: { chakra: 10 } };
    expect(check(spent, low)).not.toThrow();
  });

  it('holds a cause to the stamp, and a move to a distance changed', () => {
    const read = line({ claims: { cause: ['read-it'] } });
    expect(check({ ...read, cause: { cause: 'quicker', kind: 'slipped' } })).toThrow(/says why/);
    expect(check(line({ claims: { moved: 'neji' } }))).toThrow(/moved/);
    expect(check(line({ claims: { moved: 'neji' }, moved: ['you'] }))).toThrow(/moved/);
    expect(check(line({ claims: { moved: 'neji' }, moved: ['you', 'neji'] }))).not.toThrow();
  });

  it('holds a line that says someone held their ground to a turn that moved none of theirs', () => {
    expect(check(line({ claims: { stayed: 'neji' } }))).not.toThrow();
    expect(check(line({ claims: { stayed: 'neji' }, moved: ['you'] }))).not.toThrow();
    expect(check(line({ claims: { stayed: 'neji' }, moved: ['you', 'neji'] }))).toThrow(/ground/);
  });

  it('tells nothing of the fallen but the blow, their fall and the close', () => {
    const down: CombatEvent[] = [
      { kind: 'health', who: 'neji', to: 0, cause: 'hit', by: 'you' },
      { kind: 'fall', who: 'neji' },
    ];
    const blow = line({ named: ['you', 'neji'] });
    expect(check(...down, blow, line({ named: ['neji'], claims: { fallen: true } }))).not.toThrow();
    const later = line({ named: ['neji'], text: 'Neji shifts his stance.' });
    expect(check(...down, blow, { kind: 'status', who: 'you', statuses: [] }, later)).toThrow(
      /already down/,
    );
  });

  it('ends the grace for the fallen once their fall is told, with no event between', () => {
    const down: CombatEvent[] = [
      { kind: 'health', who: 'neji', to: 0, cause: 'hit', by: 'you' },
      { kind: 'fall', who: 'neji' },
    ];
    const fell = line({ named: ['neji'], claims: { fallen: true } });
    const keeps = line({ named: ['neji'], text: 'Neji keeps his feet.' });
    expect(check(...down, line({ named: ['you', 'neji'] }), fell, keeps)).toThrow(/already down/);
  });

  it('fails a line told with no template that fit, and claims it can’t weigh', () => {
    expect(check(line({ claims: { unfit: true } }))).toThrow(/no template/);
    expect(check(line({ claims: { low: { pool: 'chakra', who: 'nobody' } } }))).toThrow(/unknown/);
    expect(check(line({ claims: { standing: 'nobody' } }))).toThrow(/isn’t known/);
  });

  it('holds a line that points back to the turn it follows', () => {
    const back = line({ actor: 'neji', claims: { pointsBack: true } });
    expect(check(line({ actor: 'neji' }), back)).not.toThrow();
    expect(check(line({ actor: 'you' }), back)).toThrow(/points back/);
  });
});
