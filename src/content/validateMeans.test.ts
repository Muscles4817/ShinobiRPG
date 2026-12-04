import { ORIGINAL_PACK } from './packs/original';
import type { ContentPack, PersonDef } from './types';
import { validateMeans } from './validateMeans';

/** Every fighter can have in hand what their techniques need (`validateMeans.ts`). */

const BLADE_ART = ORIGINAL_PACK.techniques.find((t) => t.needs?.weapon === 'blade')!.id;
const KNUCKLES = ORIGINAL_PACK.gear.find(
  (g) => g.kind === 'weapon' && g.weaponClass === 'knuckles',
)!;

function withFighter(
  arsenal: NonNullable<PersonDef['arsenal']>,
  pack: ContentPack = ORIGINAL_PACK,
) {
  const [first] = pack.people;
  const fighter = { ...first!, id: 'tester', arsenal };
  return validateMeans({ ...pack, people: [...pack.people, fighter] });
}

describe('what fighters hold for their techniques', () => {
  it('passes the shipped pack', () => {
    expect(validateMeans(ORIGINAL_PACK)).toEqual([]);
  });

  it('lets a fighter with no weapon be handed the plain one', () => {
    expect(withFighter({ techniqueIds: [BLADE_ART] })).toEqual([]);
  });

  it('reports a weapon in hand of the wrong kind', () => {
    expect(withFighter({ techniqueIds: [BLADE_ART], gearIds: [KNUCKLES.id] })).toEqual([
      'person "tester" holds a knuckles but has techniques that need a blade',
    ]);
  });

  it('reports a pack whose start village sells no plain blade', () => {
    const unsold = {
      ...ORIGINAL_PACK,
      gear: ORIGINAL_PACK.gear.filter((g) => g.kind !== 'weapon'),
    };
    expect(withFighter({ techniqueIds: [BLADE_ART] }, unsold)).toContain(
      'person "tester" needs a blade, and the start village sells no plain one',
    );
  });
});
