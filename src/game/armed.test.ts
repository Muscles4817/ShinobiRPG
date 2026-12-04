import { ctx, freshGame } from '@/test/gameFixtures';
import { shapeOf, type CombatantSetup } from '@/systems/combat';

import { enemyCombatant } from './combatants';
import { contextForPack } from './context';
import { companionCombatant, senseiCombatant } from './people/companions';

/**
 * Everyone the game sets up goes into a fight armed for what they know (`carried.ts`): gear is
 * always known in a fight, so a blade art without a blade is never played (`plan/gate.ts`), and
 * the game hands anyone who carries no weapon their arts need the pack's plain one.
 */

const naruto = contextForPack('naruto')!;

/** The techniques a fighter goes in with that their hand can't work. */
function unarmed(setup: CombatantSetup): string[] {
  const held = setup.gear?.held;
  return setup.techniques.flatMap((t) => {
    const needed = t.needs?.weapon;
    return needed && (!held || shapeOf(held) !== needed) ? [`${setup.id}: ${t.id}`] : [];
  });
}

describe('everyone goes into a fight armed', () => {
  it('hands a foe with a blade art and no blade the pack’s plain one', () => {
    const rival = enemyCombatant(ctx.content.enemies.require('rival-genin-blade'), 0, ctx);
    expect(rival.gear?.held && shapeOf(rival.gear.held)).toBe('blade');
    expect(enemyCombatant(ctx.content.enemies.require('grey-wolf'), 0, ctx).gear).toEqual({});
  });

  it('gives Tenten the blade her Iaidō Draw is worked through', () => {
    const tenten = naruto.content.people.require('tenten');
    const setup = companionCombatant(tenten, freshGame(naruto), naruto, 'Ally');
    expect(setup.gear?.held?.weaponClass).toBe('sword');
    expect(unarmed(setup)).toEqual([]);
  });

  it('leaves no person, versus fighter or foe of either pack with an art their hand can’t work', () => {
    for (const context of [ctx, naruto]) {
      const state = freshGame(context);
      const { people, duelists, enemies } = context.content;
      const persons = [...people.all, ...duelists.all].filter((p) => p.arsenal !== undefined);
      expect([
        ...persons.flatMap((p) => unarmed(companionCombatant(p, state, context, 'Ally'))),
        ...enemies.all.flatMap((e) => unarmed(enemyCombatant(e, 0, context))),
      ]).toEqual([]);
    }
  });

  it('arms every sensei, pooled ones too, for the signatures they fight with', () => {
    for (const context of [ctx, naruto]) {
      const state = freshGame(context);
      const senseis = context.content.people.all.filter((p) => p.sensei !== undefined);
      expect(senseis.some((p) => p.sensei?.pooled)).toBe(true);
      expect(senseis.flatMap((p) => unarmed(senseiCombatant(p, state, context, 'Sensei')))).toEqual(
        [],
      );
    }
  });

  it('arms a sensei for a signature they teach, not only for their kit', () => {
    const quiet = naruto.content.people.require('pool-wrong-order-quiet-blade');
    const setup = senseiCombatant(quiet, freshGame(naruto), naruto, 'Sensei');
    expect(setup.techniques.some((t) => t.needs?.weapon === 'knuckles')).toBe(true);
    expect(unarmed(setup)).toEqual([]);
  });
});
