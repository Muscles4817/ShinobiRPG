import type { CombatantSetup, CombatTechnique } from '../../contract';
import { cardId, type Card } from './cards';
import { crowdedChance, crowder, feltCrowding, withCloseQuarters } from './closeQuarters';
import { crowdWary } from './crowding';
import type { Chosen } from './slots';
import { initialFighters, plainSlots, type PlanFighter, type Round } from './state';
import type { CrowdReason } from './whyShape';
import { cardWorth } from './worth';

/** Keeping the seals clear of a crowder (`crowding.ts`). */

const base: CombatantSetup['attributes'] = {
  strength: 15,
  speed: 10,
  stamina: 15,
  chakraControl: 10,
  intellect: 20,
  perception: 15,
  willpower: 15,
  taijutsu: 10,
  ninjutsu: 25,
  genjutsu: 10,
  kenjutsu: 10,
  fuuinjutsu: 10,
};

const bolt: CombatTechnique = {
  id: 'bolt',
  name: 'Bolt',
  discipline: 'ninjutsu',
  rank: 'A',
  reach: ['close', 'mid', 'far'],
  effects: [{ verb: 'damage', power: 24 }],
  chakraCost: 20,
};
const elbow: CombatTechnique = {
  id: 'elbow',
  name: 'Elbow',
  discipline: 'taijutsu',
  rank: 'C',
  effects: [{ verb: 'damage', power: 20 }],
  chakraCost: 4,
};
/** A blade of chakra in the hand: ninjutsu, but made with no hand signs (Lightning Blade). */
const blade: CombatTechnique = {
  id: 'blade',
  name: 'Blade',
  discipline: 'ninjutsu',
  rank: 'A',
  reach: ['close'],
  effects: [{ verb: 'damage', power: 22 }],
  chakraCost: 20,
  tags: { execution: { handSigns: false } },
};
/** A clone technique of three signs (Lightning Style: Shadow Clone): no attack. */
const clones: CombatTechnique = {
  id: 'clones',
  name: 'Clones',
  discipline: 'ninjutsu',
  rank: 'A',
  reach: ['close', 'mid', 'far'],
  effects: [{ verb: 'clone', power: 2 }],
  chakraCost: 20,
};

interface Caster {
  readonly attributes?: Partial<CombatantSetup['attributes']>;
  readonly techniques?: readonly CombatTechnique[];
  /** What the caster has slotted at each distance; all their techniques when absent. */
  readonly slots?: readonly CombatTechnique[];
  readonly crowdedOut?: PlanFighter['crowdedOut'];
}

/** A fighter no one plans for: a bout only watched (`ownPlan`). */
const planless = ({ ownPlan: _own, ...f }: PlanFighter): PlanFighter => f;

const setup = (id: string, extra: Partial<CombatantSetup>): CombatantSetup => ({
  id,
  name: id,
  attributes: base,
  health: 100,
  maxHealth: 100,
  chakra: 100,
  maxChakra: 100,
  techniques: [],
  ...extra,
});

function closeRound({ attributes = {}, techniques = [bolt], slots, crowdedOut }: Caster): Round {
  const fighters = initialFighters({
    player: setup('caster', { attributes: { ...base, ...attributes }, techniques }),
    allies: [],
    enemies: [
      setup('rusher', {
        attributes: { ...base, speed: 35, taijutsu: 35, ninjutsu: 5 },
        techniques: [elbow],
      }),
    ],
    canFlee: false,
  });
  const ids = plainSlots((slots ?? techniques).map((t) => cardId({ kind: 'jutsu', technique: t })));
  const slotted = (f: PlanFighter): PlanFighter =>
    f.id === 'caster'
      ? { ...f, loadout: { close: ids, mid: ids, far: ids }, ...(crowdedOut ? { crowdedOut } : {}) }
      : f;
  return {
    number: 1,
    fighters: withCloseQuarters(fighters.map(planless).map(slotted)),
    range: 'close',
    story: [],
    seen: {},
    intents: {},
    watching: true,
    // Traced, so what a choice weighed is kept (`decisionLog.ts`).
    decisions: [],
  };
}

const caster = (round: Round): PlanFighter => round.fighters.find((f) => f.id === 'caster')!;
const rusher = (round: Round): PlanFighter => round.fighters.find((f) => f.id === 'rusher')!;
const casting = (round: Round, technique = bolt): Chosen => ({
  card: { kind: 'jutsu', technique },
  target: rusher(round),
  why: 'slot',
});
const crowdOf = (chosen: Chosen) => chosen.reasons?.find((r): r is CrowdReason => r.k === 'crowd');
const idOf = (card: Card) => cardId(card);

describe('keeping the seals clear of a crowder', () => {
  it('a caster sure to lose the seals, with nothing signless to throw, steps back', () => {
    // Quick on their feet, slow with their seals: the step back makes room more often than not.
    const round = closeRound({ attributes: { speed: 40, chakraControl: 0 } });
    expect(crowdWary(round, caster(round), casting(round))).toMatchObject({
      card: { kind: 'step', direction: 'back' },
      why: 'crowded',
    });
  });

  it('casts anyway when the crowder would only follow a step back, and says what it weighed', () => {
    const round = closeRound({ attributes: { speed: 30, chakraControl: 20 } });
    const chosen = casting(round);
    const kept = crowdWary(round, caster(round), chosen);
    expect(kept).toMatchObject({ card: chosen.card, why: 'slot' });
    const reason = crowdOf(kept);
    expect(reason?.foe).toBe('rusher');
    expect(reason?.risk).toBeGreaterThan(0.5);
    expect(reason?.options[0]?.v).toBeGreaterThan(reason?.room ?? Infinity);
  });

  it('throws something signless instead when it beats the cast after its risk', () => {
    const round = closeRound({ attributes: { taijutsu: 25 }, techniques: [bolt, elbow] });
    expect(crowdWary(round, caster(round), casting(round))).toMatchObject({
      card: { kind: 'jutsu', technique: { id: 'elbow' } },
      target: { id: 'rusher' },
      why: 'crowded',
    });
  });

  it('weighs without keeping the reasons in a fight that isn’t traced', () => {
    const { decisions: _traced, ...plain } = closeRound({
      attributes: { speed: 30, chakraControl: 20 },
    });
    const chosen = casting(plain);
    expect(crowdWary(plain, caster(plain), chosen)).toBe(chosen);
  });

  it('casts anyway with a dull mind, or with the player’s own plan', () => {
    const dull = closeRound({ attributes: { intellect: 2 } });
    const dullCast = casting(dull);
    expect(crowdWary(dull, caster(dull), dullCast)).toBe(dullCast);
    const { watching: _watched, ...shown } = closeRound({});
    const own = (f: PlanFighter): PlanFighter => (f.isPlayer ? { ...f, ownPlan: true } : f);
    const playing = { ...shown, fighters: shown.fighters.map(own) };
    const ownCast = casting(playing);
    expect(crowdWary(playing, caster(playing), ownCast)).toBe(ownCast);
  });

  it('casts a strong attack whose worth carries its risk, even with something signless to hand', () => {
    const weak: CombatTechnique = { ...elbow, id: 'jab', effects: [{ verb: 'damage', power: 4 }] };
    const round = closeRound({
      attributes: { speed: 40, chakraControl: 30 },
      techniques: [bolt, weak],
    });
    expect(crowdWary(round, caster(round), casting(round)).card).toMatchObject({
      technique: { id: 'bolt' },
    });
  });

  it('lays armour rather than step back while the seals more likely hold', () => {
    const shroud: CombatTechnique = {
      id: 'skin',
      name: 'Skin',
      discipline: 'ninjutsu',
      rank: 'C',
      effects: [{ verb: 'shroud', power: 10, kind: 'earth' }],
      chakraCost: 10,
    };
    const round = closeRound({
      attributes: { speed: 35, chakraControl: 25 },
      techniques: [shroud, bolt],
      slots: [shroud],
    });
    const armour: Chosen = {
      card: { kind: 'jutsu', technique: shroud },
      target: undefined,
      why: 'slot',
    };
    expect(crowdWary(round, caster(round), armour).card).toBe(armour.card);
  });

  it('casts anyway when the seals are quick and sure enough', () => {
    const round = closeRound({ attributes: { speed: 50, chakraControl: 50 } });
    const chosen = casting(round);
    expect(crowdWary(round, caster(round), chosen)).toBe(chosen);
  });
});

describe('a crowded cast weighed against the rest of the plan', () => {
  // A crowder who outpaces the caster: no room to be had by stepping back.
  const outpaced = { speed: 20, chakraControl: 30, ninjutsu: 30 };

  it('plays a signless slotted card rather than cast three signs into a crowd at risk', () => {
    const round = closeRound({ attributes: outpaced, techniques: [clones, blade] });
    const self = caster(round);
    const risk = crowdedChance(self, rusher(round), 3);
    expect(risk).toBeGreaterThanOrEqual(0.6);
    const chosen = crowdWary(round, self, casting(round, clones));
    expect(chosen).toMatchObject({ card: { technique: { id: 'blade' } }, why: 'crowded' });
    const reason = crowdOf(chosen);
    expect(reason?.options.map((o) => o.card)).toEqual(['jutsu:clones', 'jutsu:blade']);
  });

  it('keeps a lasting cast while its seals more likely hold, though a signless attack is to hand', () => {
    const quick: CombatTechnique = { ...clones, id: 'quick', rank: 'E' };
    const round = closeRound({
      attributes: { ...outpaced, speed: 25 },
      techniques: [quick, blade],
    });
    const risk = crowdedChance(caster(round), rusher(round), 1);
    expect(risk).toBeGreaterThanOrEqual(0.25);
    expect(risk).toBeLessThan(0.5);
    const chosen = crowdWary(round, caster(round), casting(round, quick));
    expect(idOf(chosen.card)).toBe('jutsu:quick');
    expect(crowdOf(chosen)?.options.map((o) => o.card)).toEqual(['jutsu:quick', 'jutsu:blade']);
  });

  it('reckons a crowder who broke these seals before as likelier to break them again', () => {
    const fresh = closeRound({ attributes: outpaced, techniques: [bolt, elbow] });
    const risk = crowdedChance(caster(fresh), rusher(fresh), 3);
    const bitten = closeRound({
      attributes: outpaced,
      techniques: [bolt, elbow],
      crowdedOut: { rusher: { at: risk, times: 1 } },
    });
    expect(feltCrowding(caster(bitten), rusher(bitten), 3)).toBeGreaterThan(risk);
    // Broken only at a likelier chance, a safer cast is reckoned as it is.
    const safer = closeRound({
      attributes: outpaced,
      crowdedOut: { rusher: { at: risk + 0.1, times: 1 } },
    });
    expect(feltCrowding(caster(safer), rusher(safer), 3)).toBe(risk);
    const before = crowdOf(crowdWary(fresh, caster(fresh), casting(fresh)));
    expect(before).toBeDefined();
    const after = crowdOf(crowdWary(bitten, caster(bitten), casting(bitten)));
    expect(after?.options[0]?.v).toBeLessThan(before?.options[0]?.v ?? 0);
  });

  it('a second cast into the same crowder, as likely to come apart, is weighed down', () => {
    // Quick enough that a step back would make room some of the time.
    const room = { speed: 40, chakraControl: 10 };
    const fresh = closeRound({ attributes: room });
    const risk = crowdedChance(caster(fresh), rusher(fresh), 3);
    const first = crowdWary(fresh, caster(fresh), casting(fresh));
    expect(first.card).toMatchObject({ technique: { id: 'bolt' } });
    const bitten = closeRound({ attributes: room, crowdedOut: { rusher: { at: risk, times: 1 } } });
    const second = crowdWary(bitten, caster(bitten), casting(bitten));
    expect(second).toMatchObject({ card: { kind: 'step', direction: 'back' }, why: 'crowded' });
  });

  it('grows warier with each break only so far', () => {
    const fresh = closeRound({ attributes: outpaced });
    const risk = crowdedChance(caster(fresh), rusher(fresh), 3);
    const often = closeRound({
      attributes: outpaced,
      crowdedOut: { rusher: { at: risk, times: 20 } },
    });
    expect(feltCrowding(caster(often), rusher(often), 3)).toBeLessThanOrEqual(risk + 0.2 + 1e-9);
  });
});

describe('who counts the risk of a cast', () => {
  const at = (round: Round, crowding?: boolean) =>
    cardWorth(
      caster(round),
      rusher(round),
      { kind: 'jutsu', technique: bolt },
      {
        band: 'close',
        fighters: round.fighters,
        ...(crowding === undefined ? {} : { crowding }),
      },
    ) ?? 0;

  it('a mind that reads the fight, never a dull one', () => {
    const sharp = closeRound({});
    expect(at(sharp)).toBeLessThan(at(sharp, false));
    const dull = closeRound({ attributes: { intellect: 2 } });
    expect(at(dull)).toBe(at(dull, false));
  });

  it('no one going still crowds a caster', () => {
    const round = closeRound({});
    const still = {
      ...round,
      fighters: round.fighters.map((f) =>
        f.id === 'rusher' ? { ...f, meditating: { techniqueId: 'sage', health: f.health } } : f,
      ),
    };
    expect(crowder(still, caster(still))).toBeUndefined();
    expect(at(still)).toBe(at(still, false));
  });
});
