import { createRng } from '@/core';
import { contextForPack } from '@/game/context';
import { createVersus } from '@/game/versus/match';
import { decisionsOf, type CombatState, type RangeBand } from '@/systems/combat';
import { findCard, isOffence, playable } from '@/systems/combat/engines/plan/cards';
import { bandOf } from '@/systems/combat/engines/plan/distance';
import { chakraTaken } from '@/systems/combat/engines/plan/effort';
import { fighterModel } from '@/systems/combat/engines/plan/fighterModel';
import { spendsReserve } from '@/systems/combat/engines/plan/pacing';
import { decode, type PlanFighter } from '@/systems/combat/engines/plan/state';

/**
 * A signature fighter fights as they are known to: Neji Hyūga, a Gentle Fist close fighter, built
 * from the naruto pack as versus builds him, closes in and fights with his clan's palms, never
 * standing off throwing shuriken (the fight records that showed him doing that are why the
 * fighter model exists: `fighterModel.ts`). Fought by instinct, as the pipeline fights.
 */

const naruto = contextForPack('naruto')!;
const GENTLE_FIST_CLAN = 'hyuga';
/** Fair opponents: genin of his years, one who fights from range and one who closes in. */
const OPPONENTS = ['person:tenten', 'person:kiba'] as const;
const SEEDS = [1, 2, 3] as const;
const MOST = 0.5;

/** Neji as a foe (pacing is for those who fight by judgement, never the player). */
function neji(seed = 1): { state: CombatState; neji: PlanFighter } {
  const made = createVersus(naruto, { side: ['person:tenten'], foes: ['person:neji'], seed });
  if (!made.ok) throw new Error(made.error);
  const state = made.value.combat!;
  return { state, neji: decode(state).fighters.find((f) => !f.isPlayer)! };
}

const hyuga = (id: string) => naruto.content.techniques.require(id).clan === GENTLE_FIST_CLAN;
const technique = (f: PlanFighter, id: string) => f.techniques.find((t) => t.id === id)!;

describe('Neji, as the fighter model reads him', () => {
  it('fights from close, is known by his Gentle Fist, and keeps a finisher he can pay for', () => {
    const { neji: f } = neji();
    const model = fighterModel(f);
    expect(model.home).toBe('close');
    expect(f.keepAt).toBe('close');
    expect(model.signature.length).toBeGreaterThan(0);
    expect(model.signature.every(hyuga)).toBe(true);
    const finisher = technique(f, model.finishers[0]!);
    expect(hyuga(finisher.id)).toBe(true);
    expect(chakraTaken(f, finisher)).toBeLessThanOrEqual(f.maxChakra);
  });

  it('plays Sixty-Four Palms from a full tank, and is never shut out of his arts', () => {
    const { neji: f } = neji();
    const palms = { kind: 'jutsu', technique: technique(f, 'sixty-four-palms') } as const;
    expect(playable(f, palms)).toBe(true);
    expect(spendsReserve(f, palms)).toBe(false);
    // However low he runs, some Gentle Fist card he can pay for is never kept back.
    for (let chakra = f.maxChakra; chakra >= 0; chakra -= 1) {
      const low = { ...f, chakra };
      const open = f.techniques.filter((t) => {
        const card = { kind: 'jutsu', technique: t } as const;
        return hyuga(t.id) && chakraTaken(f, t) > 0 && playable(low, card);
      });
      const kept = open.filter((t) => spendsReserve(low, { kind: 'jutsu', technique: t }));
      if (open.length > 0) expect(kept.length).toBeLessThan(open.length);
    }
  });
});

interface Attack {
  readonly card: string;
  readonly band: RangeBand;
}

/** Every attack a fighter (Neji unless named) makes in one watched bout, and from where. */
function attacksIn(foe: string, seed: number, who = 'person:neji'): Attack[] {
  const made = createVersus(naruto, { side: [who], foes: [foe], seed, watch: true });
  if (!made.ok) throw new Error(made.error);
  const engine = naruto.engines[0]!;
  const rng = createRng(seed);
  let state = made.value.combat!;
  const attacks: Attack[] = [];
  for (let i = 0; i < 200 && !engine.outcome(state); i++) {
    const before = decode(state);
    const self = before.fighters.find((f) => f.isPlayer)!;
    const seen = decisionsOf(state).length;
    const begin = engine.view(state).options.some((o) => o.id === 'begin');
    const next = engine.act(state, { optionId: begin ? 'begin' : 'next' }, rng);
    if (!next.ok) throw new Error(next.error);
    state = next.value;
    const turns = decisionsOf(state)
      .slice(seen)
      .filter((d) => d.phase === 'turn' && d.fighterId === self.id);
    for (const d of turns) {
      const card = findCard(self, d.card);
      if (card && isOffence(card)) attacks.push({ card: d.card, band: bandOf(before, self) });
    }
  }
  return attacks;
}

describe('Neji in a bout', () => {
  const fights = OPPONENTS.flatMap((foe) => SEEDS.map((seed) => attacksIn(foe, seed)));
  const all = fights.flat();
  const share = (test: (a: Attack) => boolean) => all.filter(test).length / all.length;
  const gentle = (a: Attack) => a.card.startsWith('jutsu:') && hyuga(a.card.slice(6));

  it('closes the distance and makes most of his attacks up close', () => {
    for (const fight of fights) expect(fight.some((a) => a.band === 'close')).toBe(true);
    expect(share((a) => a.band === 'close')).toBeGreaterThan(MOST);
  });

  it('fights with his Gentle Fist up close, and seldom stands off throwing', () => {
    const jutsu = all.filter((a) => a.card.startsWith('jutsu:'));
    expect(jutsu.filter(gentle).length).toBeGreaterThan(jutsu.length * MOST);
    expect(all.filter(gentle).every((a) => a.band === 'close')).toBe(true);
    expect(share((a) => a.card === 'jutsu:shuriken-jutsu')).toBeLessThan(0.15);
    console.warn(
      `Neji: ${all.length} attacks; close ${share((a) => a.band === 'close').toFixed(2)}, ` +
        `Gentle Fist ${share(gentle).toFixed(2)}, ` +
        `shuriken ${share((a) => a.card === 'jutsu:shuriken-jutsu').toFixed(2)}`,
    );
  });
});

/**
 * Other signature fighters, one close and one who fights from mid, each against a fair foe: each
 * makes most of their attacks from where their model says they fight, and most with the art they
 * are known by. Rock Lee's is his taijutsu (his style plays as his strike, `repertoire.ts`);
 * Gaara's his sand, read from what each technique spends or draws (`dustCost`, `dustDraw`).
 */
const KNOWN = [
  { who: 'person:lee', foe: 'person:neji', home: 'close', art: 'taijutsu' },
  { who: 'person:gaara', foe: 'person:lee', home: 'mid', art: 'sand' },
] as const;
const KNOWN_SEEDS = [1, 2] as const;

describe.each(KNOWN)('$who in a bout', ({ who, foe, home, art }) => {
  const made = createVersus(naruto, { side: [who], foes: [foe], seed: 1 });
  if (!made.ok) throw new Error(made.error);
  const self = decode(made.value.combat!).fighters.find((f) => f.isPlayer)!;
  const all = KNOWN_SEEDS.flatMap((seed) => attacksIn(foe, seed, who));
  const known = (a: Attack): boolean => {
    if (a.card === 'strike') return art === 'taijutsu';
    if (!a.card.startsWith('jutsu:')) return false;
    const t = technique(self, a.card.slice(6));
    if (art === 'sand') return (t.dustCost ?? 0) > 0 || (t.dustDraw ?? 0) > 0;
    return t.discipline === 'taijutsu';
  };
  const share = (test: (a: Attack) => boolean) => all.filter(test).length / all.length;

  it('is read as fighting where they are known to, and fights there', () => {
    expect(fighterModel(self).home).toBe(home);
    expect(share((a) => a.band === home)).toBeGreaterThan(MOST);
  });

  it('fights with the art they are known by', () => {
    expect(share(known)).toBeGreaterThan(MOST);
    console.warn(
      `${who}: ${all.length} attacks; at ${home} ${share((a) => a.band === home).toFixed(2)}, ` +
        `by their ${art} ${share(known).toFixed(2)}`,
    );
  });
});
