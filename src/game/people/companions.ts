import type { ClanDef, PersonDef } from '@/content';
import type { CombatantSetup, CombatPerk, CombatTrait } from '@/systems/combat';
import type { Discipline } from '@/systems/techniques';
import { MAX_HEALTH } from '@/systems/vitals';

import { attributesOf } from '../combatants';
import { carriedInto } from '../carried';
import { walkingByRank } from '../footing';
import type { GameContext } from '../context';
import type { GameState } from '../state';
import { doableNow } from './capable';
import { personStats } from './progress';
import { pronounsOf } from './pronouns';
import { clanSize } from '../bodySize';
import { personHive } from '../hives/hive';
import { personDust } from '../dust/dust';
import { withPuppets } from '../puppets';
import { withCalls } from '../combatants';

/**
 * Genin who fight beside you (teammates) or against you (sparring partners), from their real
 * stats: what they were made with plus how far they have grown (`people/progress.ts`).
 */

/** Combatant ids for people start with this, so a fight's people can be traced back. */
export const PERSON_PREFIX = 'person:';

/** A person's combatant id in any fight they are in. */
export function personCombatantId(personId: string): string {
  return `${PERSON_PREFIX}${personId}`;
}

/**
 * How a genin fights follows from what they're good at: taijutsu specialists only fight up
 * close, blade specialists are quick on their feet, genjutsu specialists hide in illusions.
 * Ninjutsu and fūinjutsu specialists fight at any range.
 */
const SPECIALTY_KIT: Readonly<Record<Discipline, readonly CombatTrait[]>> = {
  taijutsu: ['brawler'],
  kenjutsu: ['swift'],
  genjutsu: ['illusionist'],
  ninjutsu: [],
  fuuinjutsu: [],
};

export function companionTraits(person: PersonDef): readonly CombatTrait[] {
  return person.specialty ? SPECIALTY_KIT[person.specialty] : [];
}

/**
 * What a person fights with: the part of their own arsenal they can do by now (`capable.ts`),
 * else what a genin knows: the academy's techniques, their specialty's starter, their clan's,
 * and the half of each person's combination technique in their specialty (no clan's, none
 * that needs a beast), so a teammate can join yours.
 */
function companionTechniques(
  person: PersonDef,
  state: GameState,
  ctx: GameContext,
): readonly string[] {
  const ready = person.arsenal ? doableNow(person, state, ctx, person.arsenal.techniqueIds) : [];
  if (ready.length > 0) return ready;
  const { content } = ctx;
  const specialty: Discipline | undefined = person.specialty;
  const clan = person.clanId ? content.clans.get(person.clanId) : undefined;
  // Only halves a person can know whose partner a person can know too: a beast's half, and the
  // human half that needs a beast beside it, wait for a companion (`companions/arts.ts`).
  const beasts = new Set(
    content.companionKinds.all.flatMap((k) => (k.techniques ?? []).map((t) => t.techniqueId)),
  );
  const combos = content.techniques.all.filter(
    (t) =>
      t.combo &&
      !t.clan &&
      t.discipline === specialty &&
      !beasts.has(t.id) &&
      !beasts.has(t.combo.partnerTechniqueId),
  );
  return [
    ...new Set([
      ...content.academyTechniques,
      ...(specialty ? [content.disciplineStarters[specialty]] : []),
      ...(clan?.startingTechniqueIds ?? []),
      ...combos.map((t) => t.id),
    ]),
  ];
}

/** A person as a combatant, fully rested. `tag` labels them on the fight screen. */
export function companionCombatant(
  person: PersonDef,
  state: GameState,
  ctx: GameContext,
  tag: string,
): CombatantSetup {
  const stats = personStats(person, state);
  const clan = person.clanId ? ctx.content.clans.get(person.clanId) : undefined;
  const hive = personHive(stats, clan, ctx);
  const dust = personDust(
    { clan, dustId: person.arsenal?.dust, vessel: person.arsenal?.dustVessel },
    ctx,
  );
  const techniques = companionTechniques(person, state, ctx).map((id) =>
    ctx.content.techniques.require(id),
  );
  const fighter: CombatantSetup = {
    id: personCombatantId(person.id),
    name: person.name,
    grammar: pronounsOf(person),
    tag,
    attributes: attributesOf(stats),
    health: MAX_HEALTH,
    maxHealth: MAX_HEALTH,
    chakra: hive.chakra,
    maxChakra: hive.chakra,
    ...(hive.swarm ? { swarm: hive.swarm } : {}),
    ...(dust ? { dust } : {}),
    techniques,
    traits: companionTraits(person),
    ...perksOf(person, clan),
    ...carriedInto(person.arsenal, techniques, ctx),
    ...clanSize(person.clanId, ctx),
  };
  // A summoner brings their summons (`arsenal.summons`), called from the kit in the fight.
  const summons = (person.arsenal?.summons ?? []).map((id) => ctx.content.summons.require(id));
  return withPuppets(withCalls(fighter, summons, ctx), person.arsenal?.puppets ?? [], ctx);
}

/** What an awakened bloodline gives anyone born to it, as it does you (`combatants.ts`). */
function bloodlinePerks(clan: ClanDef | undefined): CombatPerk[] {
  const bloodline = clan?.kekkeiGenkai;
  return bloodline && !bloodline.dormant ? ['insight', ...(bloodline.perks ?? [])] : [];
}

/**
 * A person's perks in a fight: their arsenal's, their clan's awakened bloodline (a Byakugan
 * sees), and walking on water and trees by rank; and any they keep covered until the fight calls
 * for them.
 */
function perksOf(
  person: PersonDef,
  clan: ClanDef | undefined,
): Pick<CombatantSetup, 'perks' | 'veiled'> {
  const owned = [...(person.arsenal?.perks ?? []), ...bloodlinePerks(clan)];
  const perks = [...new Set([...owned, ...walkingByRank(person.rank)])];
  const veiled = person.arsenal?.veiled ?? [];
  return {
    ...(perks.length > 0 ? { perks } : {}),
    ...(veiled.length > 0 ? { veiled } : {}),
  };
}

/**
 * Your sensei beside you: their real stats, what a shinobi of their specialty knows, the
 * signature techniques they teach (those they can do), and their chakra nature.
 */
export function senseiCombatant(
  person: PersonDef,
  state: GameState,
  ctx: GameContext,
  tag: string,
): CombatantSetup {
  const base = companionCombatant(person, state, ctx, tag);
  const known = new Set(base.techniques.map((t) => t.id));
  const signatures = doableNow(person, state, ctx, person.teacher?.teaches ?? [])
    .filter((id) => !known.has(id))
    .map((id) => ctx.content.techniques.require(id));
  const nature = person.sensei?.nature;
  const all = [...base.techniques, ...signatures];
  // Armed for everything they fight with, signatures included (`carried.ts`).
  return {
    ...base,
    techniques: all,
    ...carriedInto(person.arsenal, all, ctx),
    ...(nature ? { nature } : {}),
  };
}
