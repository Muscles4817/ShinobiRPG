import { contextForPack } from '@/game/context';
import { createVersus } from '@/game/versus/match';
import { versusRoster } from '@/game/versus/roster';
import { fighterModel } from '@/systems/combat/engines/plan/fighterModel';
import { decode } from '@/systems/combat/engines/plan/state';

/**
 * Who every fighter of each pack is, as the fighter model reads them (`fighterModel.ts`): where
 * their kit leans, where they fight from, and whether they make for it before anything ("makes
 * for"). Kept as a file so a change to content or to the model that turns a fighter into someone
 * else shows in review, fighter by fighter.
 */

const PACKS = ['naruto', 'original'] as const;

function homesOf(pack: (typeof PACKS)[number]): string[] {
  const ctx = contextForPack(pack)!;
  const people = versusRoster(ctx).filter((f) => f.id.startsWith('person:'));
  const foe = people[0]!.id;
  return people.flatMap((person) => {
    const made = createVersus(ctx, { side: [person.id], foes: [foe], seed: 1 });
    if (!made.ok) return [`${person.id}: ${made.error}`];
    const self = decode(made.value.combat!).fighters.find((f) => f.isPlayer)!;
    const { lean, home, makesForHome } = fighterModel(self);
    const makes = makesForHome ? `, makes for ${home}` : '';
    return [`${person.id.slice('person:'.length)}: leans ${lean}, fights from ${home}${makes}`];
  });
}

describe('who each fighter is', () => {
  it('reads every fighter of both packs', async () => {
    const text = PACKS.map((pack) => [`== ${pack}`, ...homesOf(pack)].join('\n')).join('\n\n');
    await expect(`${text}\n`).toMatchFileSnapshot('./goldens/fighter-homes.txt');
  });
});
