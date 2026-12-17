---
paths:
  - "src/content/shared/bestiary/**"
  - "src/content/shared/foreignShinobi/**"
  - "src/content/enemies.ts"
  - "src/content/packs/*/enemies.ts"
  - "src/content/packs/*/bestiaryKit.ts"
  - "src/content/packs/*/shinobiVillages.ts"
  - "src/content/packs/*/duelists/**"
  - "src/content/validateDuelists.ts"
  - "src/content/validateChakraBeasts.ts"
  - "src/content/validateRetinues.ts"
  - "src/game/foeNames.ts"
  - "src/game/retinueSight.ts"
  - "src/test/bench/bestiary*.ts"
  - "src/test/bench/foreign*.ts"
---

# Foes: enemies, the bestiary and versus fighters

## Recipes

- **Add an enemy:** add an `EnemyDef` (stats, techniques, a `danger` that fits its strength,
  optional `nature`, `traits`, and `healthScale` for a creature bigger or smaller than a person) to the
  pack's `enemies` (a foe with a name of their own is `proper`, with `pronouns`; a common one is
  "the bandit thug" in the story, from its `noun` when lower case won't do: `game/foeNames.ts`) and use it in a mission's combat stage. A new trait goes in
  `COMBAT_TRAITS`, its rule in `rules/kit.ts` or `rules/conditions.ts`, its counter text in
  `game/scouting.ts`, and every engine must honour it.
- **Add a bestiary foe:** a foe of a trade or country (bandits, samurai, pirates, beasts by
  biome) rather than of one job goes in the shared bestiary (`content/shared/bestiary/`), which
  every pack takes through its `FoeKit` (`packs/<id>/bestiaryKit.ts`: a technique of its own for
  each `FOE_ROLES` role the foes ask for, and in `gear` a piece of its own for each
  `FOE_GEAR_ROLES` role). Write it for the kind of place it lives, not today's
  towns. Plain animals have no chakra or techniques. A foe known by its kit `carries` gear and
  tools (`CarriedKit`, the same shape as an arsenal's, read by `carriedInto` and validated in
  `validateCarried.ts`); a read names what it wears and, past a glance, its pouch
  (`game/scoutingCarried.ts`). The bestiary bench
  (`src/test/bench/bestiaryCast.ts`) fights each at the scale its danger means.
- **Add another village's shinobi:** a `ShinobiVillage` in the pack's `shinobiVillages.ts` (a
  `short` word for foe names, a `headband` line, its `natures`, twelve `rogueNames`), with the
  pack's `NatureKit` (a shot, a heavier and a jōnin's technique per element). Every archetype
  (`shared/foreignShinobi/archetypes.ts`: scout, vanguard, sensor, medic, trapper, captain) at
  every grade becomes a foe (`foe-<village>-<archetype>-<grade>`), and every chūnin and jōnin
  archetype a named missing-nin (`rogue-<village>-<archetype>-<grade>`). A village needn't be on
  the map. Tune the archetypes, never one village's foes; the foreign shinobi bench
  (`foreignBench*.test.ts`) fights them all.
- **Add a chakra beast:** an animal changed by chakra (`docs/design/chakra-beasts-plan.md`)
  goes in `content/shared/bestiary/chakraBeasts.ts` with `chakraBeast: true`, chakra, techniques
  of its own (`beastArts.ts`, `beastArtsWater.ts`: no person learns them, so they need no other
  source and nobody else may hold them; `validateChakraBeasts.ts`) and any gift as `perks`
  (mimicry, foresight) or a hive or dust shield. The bestiary bench fights it like any foe.
- **Give a foe a companion:** add the companion as its own `EnemyDef` (stats, a `danger` no
  worse than its master's, its traits and `healthScale`) and list it in the master's `retinue`
  with a `tell` (`open` at heel, `kept` out of sight, `hidden` inside the body). Validation
  checks the link; the fight, scouting and the notice pick it up.
- **Add a versus-only fighter (a duelist):** a `PersonDef` in the pack's `duelists`
  (`packs/naruto/duelists/`, a file each with their own techniques and gear): shinobi or genin
  (as they stand at canon's start, unless deliberately changed), no
  schedule, no teaching, a `homeLocationId` for their village if it isn't the start one, and an
  `arsenal` (which may name `gearIds` and `tools`, carried into every fight, `summons` from the
  pack's contracts, called from the kit, and `puppets`: a
  pack's `PuppetDef`s, bodies built rather than summoned, each unsealed by its own technique as a
  call like a summon's, its maker stepping back behind it; `game/puppets.ts`). They show in versus by rank and nowhere else; their arsenal sources their
  techniques (validated in `validateDuelists.ts`). Plumbing one in moves them to `people`, where
  their techniques then need a real source.
