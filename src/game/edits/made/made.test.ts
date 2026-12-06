import { combatScene } from '@/game';
import { deserialize, serialize } from '@/game/persistence/save';
import { createVersus } from '@/game/versus/match';
import { contenderOf } from '@/game/versus/roster';
import { playerSetup } from '@/game/versus/sides';
import { draft as creationDraft, fightOut } from '@/test/gameFixtures';

import { contextForPack } from '../../context';
import { createNewGame } from '../../creation';
import { packEdits, readEditBook, withPackEdits, writeEditBook, EMPTY_BOOK } from '../book';
import { editTechniques } from '../edit';
import { NO_EDITS, type ContentEdits } from '../state';
import { fighterEditor } from '../view';
import { readingOf } from '@/systems/combat';

import { deliveryChoicesFor } from './choices';
import {
  BLANK_DRAFT,
  asksDelivery,
  draftOf,
  draftProblems,
  keepProblems,
  madeTechnique,
  withDiscipline,
  type TechniqueDraft,
} from './draft';
import { dropTechnique, keepTechnique, resetFighters } from './edit';
import { madeFrom } from './read';
import { forgeView, madeShelf } from './view';

/** Techniques made in the editor: kept as new content, given to fighters, fought with. */

const naruto = contextForPack('naruto')!;
const KAKASHI = 'person:kakashi';

const COMET: TechniqueDraft = {
  ...BLANK_DRAFT,
  name: 'Lantern Comet',
  description: 'A ball of fire flung high, falling like a lantern cut loose.',
  delivery: 'thrown',
  element: 'fire',
  rank: 'C',
  effects: [
    { verb: 'damage', power: 18, options: { hits: 2 } },
    { verb: 'afflict', power: 4, options: { harm: 'burn' } },
  ],
};

function edited(edits: ContentEdits) {
  return contextForPack('naruto', edits)!;
}

function kept(draft: TechniqueDraft = COMET) {
  const result = keepTechnique(naruto, draft, null);
  if (!result) throw new Error('the draft should be ready');
  return result;
}

describe('a made technique', () => {
  it('becomes a technique of the world, under an id of its own', () => {
    const { edits, id } = kept();
    expect(id).toBe('made-lantern-comet');
    const def = edited(edits).content.techniques.require(id);
    expect(def).toMatchObject({ name: 'Lantern Comet', element: 'fire', rank: 'C', chakraCost: 0 });
    expect(def.effects).toEqual([
      { verb: 'damage', power: 18, hits: 2 },
      { verb: 'afflict', power: 4, harm: 'burn' },
    ]);
    expect(def.tags).toEqual({ delivery: ['thrown'] });
  });

  it('isn’t kept until it says how it reaches, unless its verbs or art settle it', () => {
    const unsaid = { ...COMET, delivery: null };
    expect(asksDelivery(unsaid)).toBe(true);
    expect(draftProblems(unsaid)).toEqual([]);
    expect(keepProblems(unsaid)).toEqual(['Say how it reaches its target.']);
    expect(keepTechnique(naruto, unsaid, null)).toBeNull();
    const blade = { ...unsaid, discipline: 'kenjutsu' as const, element: null };
    expect(asksDelivery(blade)).toBe(false);
    expect(keepProblems(blade)).toEqual([]);
    expect(madeTechnique(blade, 'made-x').tags).toBeUndefined();
    const crowd = { ...unsaid, effects: [{ verb: 'clone' as const, power: 10, options: {} }] };
    expect(keepProblems(crowd)).toEqual([]);
  });

  it('offers only the ways of reaching that suit its art, and refuses one that doesn’t', () => {
    expect(deliveryChoicesFor('genjutsu').map((c) => c.id)).toEqual([
      'eye-contact',
      'sound',
      'senses',
    ]);
    expect(deliveryChoicesFor('ninjutsu').map((c) => c.id)).not.toContain('eye-contact');
    expect(keepProblems({ ...COMET, delivery: 'eye-contact' })).toEqual([
      'Choose how it reaches from the ways that suit its art.',
    ]);
  });

  it('asks how it reaches by every effect, finished or not, as the checker and the maker do', () => {
    const unready = { verb: 'empower' as const, power: 10, options: {} };
    const rising = { ...COMET, delivery: null, effects: [unready] };
    expect(asksDelivery(rising)).toBe(false);
    expect(keepProblems(rising)).not.toContain('Say how it reaches its target.');
    expect(madeTechnique(rising, 'made-x').tags).toBeUndefined();
  });

  it('keeps its way of reaching across a change of art only where the new art offers it', () => {
    expect(withDiscipline(COMET, 'fuuinjutsu').delivery).toBe('thrown');
    expect(withDiscipline(COMET, 'genjutsu').delivery).toBeNull();
    expect(withDiscipline({ ...COMET, delivery: 'grapple' }, 'fuuinjutsu').delivery).toBeNull();
    const blade = withDiscipline(COMET, 'kenjutsu');
    expect(blade.delivery).toBeNull();
    expect(asksDelivery(blade)).toBe(false);
    expect(withDiscipline({ ...COMET, delivery: 'sound' }, 'genjutsu').delivery).toBe('sound');
  });

  it('comes back to its form as it was made', () => {
    expect(draftOf(madeTechnique(COMET, 'made-x'))).toEqual(COMET);
  });

  it('keeps its id when changed, and takes a fresh one when another has its name', () => {
    const first = kept();
    const ctx = edited(first.edits);
    const renamed = keepTechnique(ctx, { ...COMET, name: 'Falling Lantern' }, first.id)!;
    expect(edited(renamed.edits).content.techniques.require(first.id).name).toBe('Falling Lantern');
    expect(keepTechnique(ctx, COMET, null)?.id).toBe('made-lantern-comet-2');
  });

  it('says what stands in the way of keeping it, and isn’t kept until it is whole', () => {
    const unfinished: TechniqueDraft = {
      ...BLANK_DRAFT,
      lethal: true,
      effects: [
        { verb: 'knock', power: 5, options: {} },
        { verb: 'empower', power: 60, options: {} },
      ],
    };
    expect(draftProblems(unfinished)).toEqual([
      'Give it a name.',
      'Effect 1: choose what it leaves them.',
      'Effect 2: power runs from 1 to 40.',
      'Effect 2: choose at least one stat it raises.',
      'Effect 2: set health it costs each exchange.',
      'Only a technique that wounds can kill in one strike.',
    ]);
    expect(keepTechnique(naruto, unfinished, null)).toBeNull();
  });

  it('asks a move that strikes where it lands, and lets a move alone go where they fight best', () => {
    const rush: TechniqueDraft = {
      ...BLANK_DRAFT,
      name: 'Lantern Rush',
      effects: [
        { verb: 'move', power: 5, options: {} },
        { verb: 'damage', power: 10, options: {} },
      ],
    };
    expect(draftProblems(rush)).toEqual(['A move that strikes must say where it lands.']);
    const landed = { ...rush.effects[0]!, options: { to: 'close' } };
    expect(draftProblems({ ...rush, effects: [landed, rush.effects[1]!] })).toEqual([]);
    expect(draftProblems({ ...rush, effects: [rush.effects[0]!] })).toEqual([]);
  });

  it('is offered to every fighter, marked as made', () => {
    const { edits, id } = kept();
    const offered = fighterEditor(edited(edits), KAKASHI)!.choices.find((t) => t.id === id);
    expect(offered).toMatchObject({ name: 'Lantern Comet', made: true });
  });

  it('is fought with in versus by a fighter given it', () => {
    const { edits, id } = kept();
    const ctx = edited(editTechniques(edited(edits), KAKASHI, [id]));
    const made = createVersus(ctx, { side: [KAKASHI], foes: ['person:guy'], seed: 7, watch: true });
    if (!made.ok) throw new Error(made.error);
    const setup = playerSetup(contenderOf(ctx, KAKASHI)!, made.value, ctx);
    expect(setup.techniques.find((t) => t.id === id)).toMatchObject({ element: 'fire' });
    expect(combatScene(made.value, ctx)?.combatants.length).toBe(2);
    expect(fightOut(made.value, ctx).combat).toBeNull();
  });

  it('is taken from every fighter when dropped, a fighter left with none back to the pack', () => {
    const { edits, id } = kept();
    const given = editTechniques(edited(edits), KAKASHI, [id]);
    const dropped = dropTechnique(given, id);
    expect(dropped).toEqual({ fighters: {}, techniques: {} });
    expect(edited(dropped).content.techniques.get(id)).toBeUndefined();
  });

  it('outlasts resetting every fighter', () => {
    const { edits, id } = kept();
    const reset = resetFighters(editTechniques(edited(edits), KAKASHI, [id]));
    expect(reset.fighters).toEqual({});
    expect(reset.techniques?.[id]?.name).toBe('Lantern Comet');
  });
});

describe('made techniques on the device and in saves', () => {
  it('are kept in the edit book and read back the same', () => {
    const { edits } = kept();
    const book = readEditBook(writeEditBook(withPackEdits(EMPTY_BOOK, 'naruto', edits)));
    expect(packEdits(book, 'naruto')).toEqual(edits);
  });

  it('are read back only as the editor would make them', () => {
    const def = madeTechnique(COMET, 'made-comet');
    expect(madeFrom('made-comet', JSON.parse(JSON.stringify(def)))).toEqual(def);
    expect(madeFrom('comet', def)).toBeNull();
    expect(madeFrom('made-comet', { ...def, rank: 'Z' })).toBeNull();
    expect(madeFrom('made-comet', { ...def, effects: [{ verb: 'summon', power: 1 }] })).toBeNull();
    expect(madeFrom('made-comet', { ...def, effects: [{ verb: 'knock', power: 3 }] })).toBeNull();
    expect(madeFrom('made-comet', { ...def, chakraCost: 1, difficulty: 1 })).toEqual(def);
  });

  it('keep one made before the forge asked how it reaches: it fights by its art, flagged', () => {
    const { tags: _said, ...old } = madeTechnique(COMET, 'made-comet');
    const read = madeFrom('made-comet', JSON.parse(JSON.stringify(old)));
    expect(read).toEqual(old);
    expect(readingOf(read!)).toMatchObject({ sure: false, tags: { delivery: ['thrown'] } });
    const edits = { fighters: {}, techniques: { 'made-comet': read! } };
    expect(madeShelf(edited(edits))).toEqual([
      expect.objectContaining({ id: 'made-comet', reachUnsaid: true }),
    ]);
    expect(forgeView(edited(edits), draftOf(read!)).problems).toEqual([
      'Say how it reaches its target.',
    ]);
  });

  it('read a way of reaching only when it is real and suits the art', () => {
    const def = madeTechnique(COMET, 'made-comet');
    const odd = { ...def, tags: { delivery: ['teleport'] } };
    expect(madeFrom('made-comet', odd)?.tags).toBeUndefined();
    const eyes = { ...def, tags: { delivery: ['eye-contact'] } };
    expect(madeFrom('made-comet', eyes)?.tags).toBeUndefined();
  });

  it('never take from the data a way only verbs or a blade art settle', () => {
    const def = madeTechnique(COMET, 'made-comet');
    for (const settled of ['self', 'weapon', 'field', 'body']) {
      const read = madeFrom('made-comet', { ...def, tags: { delivery: [settled] } });
      expect(read?.tags).toBeUndefined();
      expect(readingOf(read!).sure).toBe(false);
    }
  });

  it('are copied into a new game and fought with after loading it', () => {
    const { edits, id } = kept();
    const ctx = edited(edits);
    const game = createNewGame({ draft: creationDraft({}, ctx), seed: 3 }, ctx);
    const loaded = deserialize(serialize(game));
    if (!loaded.ok) throw new Error(loaded.error);
    const again = contextForPack(loaded.value.packId, loaded.value.edits)!;
    expect(again.content.techniques.require(id).name).toBe('Lantern Comet');
  });
});

describe('the forge', () => {
  it('reads a draft as a fight would, in the hands of a fighter of its rank', () => {
    const view = forgeView(naruto, COMET);
    expect(view.hands).toBe('In the hands of a C-grade fighter');
    expect(view.sheet.strikes).toMatch(/two/i);
    expect(view.sheet.cost.pool).toBe('chakra');
    expect(view.sheet.cost.amount).toBeGreaterThan(0);
    expect(view.problems).toEqual([]);
  });

  it('reads an unfinished draft without the parts still missing', () => {
    const half = { ...COMET, effects: [{ verb: 'knock' as const, power: 5, options: {} }] };
    const view = forgeView(naruto, half);
    expect(view.sheet.effects).toEqual([]);
    expect(view.problems).toContain('Effect 1: choose what it leaves them.');
  });

  it('warns of a blast no fighter of its rank could cast, without refusing it', () => {
    const blast: TechniqueDraft = {
      ...COMET,
      rank: 'E',
      effects: [{ verb: 'area', power: 40, options: { size: 'vast' } }],
    };
    const view = forgeView(naruto, blast);
    expect(view.problems).toEqual([]);
    expect(view.notes[0]).toMatch(/more chakra than a fighter of its rank holds/);
  });

  it('shelves the techniques made, with who has been given each', () => {
    const { edits, id } = kept();
    const ctx = edited(editTechniques(edited(edits), KAKASHI, [id]));
    expect(madeShelf(ctx)).toEqual([
      expect.objectContaining({ id, name: 'Lantern Comet', givenTo: ['Kakashi Hatake'] }),
    ]);
    expect(madeShelf(naruto)).toEqual([]);
    expect(NO_EDITS.techniques).toBeUndefined();
  });
});
