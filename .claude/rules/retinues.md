---
paths:
  - "src/game/companions/**"
  - "src/game/contracts/**"
  - "src/game/puppetry/**"
  - "src/game/hives/**"
  - "src/game/dust/**"
  - "src/game/puppets.ts"
  - "src/systems/companions/**"
  - "src/systems/contracts/**"
  - "src/systems/puppets/**"
  - "src/systems/hives/**"
  - "src/systems/dusts/**"
  - "src/systems/combat/{dust,swarm,mind}Contract.ts"
  - "src/systems/combat/rules/{puppets,swarms,dust,shield,minds}*.ts"
  - "src/systems/combat/engines/plan/{summons,summonPlans,calls,calling,present,stillness,riding,perching,meditation,sage,puppets,puppetry,swarm,hive,dust,dustBody,shield,pooled,sharedMind,oneMind}*.ts"
  - "src/content/companions.ts"
  - "src/content/contracts.ts"
  - "src/content/puppet*.ts"
  - "src/content/strains.ts"
  - "src/content/dusts.ts"
  - "src/content/shared/{dusts,dustTechniques,puppetry,wildStrains,wildKinds,beastKinds,beastTechniques}.ts"
  - "src/content/packs/*/{companions,contracts,strains}.ts"
  - "src/content/validate{Companions,CompanionArts,Contracts,Puppetry,Puppets,Strains,Rites,Dusts}.ts"
---

# Companions, summons, puppets, hives and dust

How each works is in `docs/reference/`: `companions.md`, `summons-and-minds.md`, `puppets.md`, `hives.md` and `dust.md`. Read the one you need before changing these files.

**Decision 16, continued: retinues.**

Some fighters bring more than one body (**retinues**, `docs/design/retinue-plan.md`). By default a
companion is just one more fighter on their side, by its own judgement, fighting on if they fall; it
hits no harder for being theirs (combination techniques and what a bond unlocks are earned). A
retinue is a real advantage, never balanced away. A foe's `EnemyDef.retinue` is expanded by
`enemyParty`; each body has a `tell` (open, kept, hidden) that sets how likely a glance is to see it
before the fight (`game/retinueSight.ts`: perception, by hash, never certain short of open), and
scouting rates a foe with what it sees (`opponentPower`, `partyPower`).

## Recipes

- **Add a companion kind:** a `CompanionKindDef` in the pack's `companions.ts` (temperament, a
  grown `body` (adult strength, speed, stamina and perception, and `maturesInDays`; the body
  decides those stats, never `statBonuses`), skills that start no better than a fresh genin's
  best, `healthScale`, traits, a talent shape with
  0 for arts it never learns, names, and a `stray` haunt for kinds found on the streets, at
  places of the start village, or a `wild` haunt by biome for wild kinds; shared wild kinds live
  in `shared/wildKinds.ts`, and kinds of the chakra beasts' lines, found only after fighting one of
  their kind (`wild.after`) and with their beast's `nature`, in `shared/beastKinds.ts`; `techniques` it opens by bond stage, `handler` ones taught at a
  clinic whose `handling.teaches` lists them, and the job `roles` it takes); give a clan one with
  `ClanDef.companion`, breed a bred kind at a vet (`pups`) or hand one over from a job
  (`reward.companionKindId`). Validated in `validateCompanions.ts`; a clinic's `handling`
  (quality, price, the bond stage with the vet) and handling lore (`companionLore`, sold through
  a gear place's `loreIds`) in `validateCompanionArts.ts`.
- **Add a summoning contract:** a `ContractDef` in the pack's `contracts.ts` (its summons:
  body stats, `healthScale`, the techniques they fight with, the standing stage they answer
  from, `upkeep`, an optional `price` of blood or an offering) with a summoning technique per
  summon (a `summon` effect naming its id), offered by a job's `reward.contractId` or a
  teacher's `contract`, with the `tastes` it likes as offerings and its `parting` words. A
  contract only foes hold needs neither: list its summons on an `EnemyDef.summons` with a
  `tell`. Validated in `validateContracts.ts`.
- **Add a puppet frame, mechanism or material:** a `PuppetFrameDef`, `PuppetPartDef` (with its
  technique in `PUPPET_PART_TECHNIQUES`) or `PuppetMaterialDef` in `content/shared/puppetry.ts`;
  every pack takes the shared kit. A material must be sold by some gear place's `materialIds`
  (validated in `validatePuppetry.ts`).
- **Add a hive strain or hive clan:** a `StrainDef` in the pack's `strains.ts` (a species and
  family, the six qualities graded E to A, at least one gift, the elements it fears), a `hive`
  on the `ClanDef` naming it, and clan techniques with a `swarmCost`. A body's install adds a
  grade of toughness and size (`qualitiesInBody`). A wild strain has a `wild` haunt (biomes,
  night-only) and is found by searching a wild place of its biome (shared ones in
  `shared/wildStrains.ts`). Validated in `validateStrains.ts`. A clan's `hive.rite` lets an
  outsider take the hive later: give it a source (a compound with `keepsRite` and a head, a
  job's `reward.hiveRite`, or a person of the clan with `hiveRite`; `validateRites.ts`).
- **Add a dust kind:** a `DustDef` in `content/shared/dusts.ts` (weight, hold and draw graded E
  to A, gifts, banes, the grounds it is drawn on); every pack takes the shared list. A dust
  technique sets `dustCost` (spent) or `dustDraw` (pulled up first). A clan born to it has a
  `dust` on its `ClanDef` and clan techniques that use it; a fighter's arsenal may name one
  (`dust`). A kind no ground gives back needs `making` (materials and how), may have a `price`
  where a gear place lists it in `dustIds`, and teaches `techniqueIds` through its S-rank
  scroll, found on a job (`reward.dustScroll`; shared techniques in `shared/dustTechniques.ts`).
  Validated in `validateDusts.ts`.
