---
paths:
  - "src/systems/combat/rules/{blades,weapons,armour,focus,hits,weaponClasses,mastery,kit,items,provisions,gear,gearRank,savedGear}*.ts"
  - "src/systems/combat/gearContract.ts"
  - "src/systems/combat/engines/plan/{arms,pouch,carriedIn,provisions,tools,kits,kitNote}*.ts"
  - "src/game/gear.ts"
  - "src/game/carried.ts"
  - "src/game/weaponMastery.ts"
  - "src/game/scoutingCarried.ts"
  - "src/systems/inventory/**"
  - "src/content/shared/tools.ts"
  - "src/content/packs/*/gear.ts"
  - "src/content/validateGear.ts"
  - "src/content/validateMeans.ts"
  - "src/content/validateCarried.ts"
  - "src/content/issuedGear.ts"
  - "src/content/items.ts"
---

# Combat: gear, kit and tools

How it works is in `docs/reference/combat-gear.md`. Read it before changing these files. The meals half of decision 18 is in `.claude/rules/cooking.md`.

## Decisions (their numbers are kept)

18. **Gear counts in fights; meals count for a day.** Equipped gear (`inventory` system,
    `game/gear.ts`) never adds to stats: it rides in as `CombatantSetup.gear` (`gearContract.ts`)
    and changes the cards (a blade's cut, needed for kenjutsu, harder than a fist, first to strike
    up close unless a foe's hands are well clear of it, open to counters in an unskilled hand, and
    in the way of hand signs short of far: `rules/blades.ts`; knuckles; thrown steel and senbon;
    armour levels that trade protection for speed, eased by strength; a focus that sharpens a verb
    or art), with the rules once in `rules/weapons.ts`, `armour.ts`, `focus.ts`. **Gear is always
    known in a fight**: a fighter with none has empty hands (`bodyFrom` sets `{}`), never "armed as
    their kit suggests", and the game arms everyone it sets up (`game/carried.ts`, `armedFor`): what
    their kit names (`PersonArsenal.gearIds`, a foe's `carries`, a kit addition's `gear`), and in an
    empty hand the pack's plain weapon of the kind their arts need (`issuedWeapon`, the cheapest
    D-rank one the start village sells, as the academy issues a graduate a blade). Validation holds
    every fighter to a weapon that can work all their arts (`validateMeans.ts`).

**Decision 16, continued: kit.**

Fighters also have a **kit**: `CombatTrait`s (archer, brawler, illusionist, armoured, swift, pack,
coward, spirit) on `EnemyDef.traits` → `CombatantSetup.traits`. What they mean lives once in
`rules/kit.ts` (reach, which a technique that names its own reach overrides, `namesReach`, so an
archer's senbon still fly up close; `kitDamageScale` by `AttackKind`, pack, coward) and
`rules/conditions.ts` (Hidden and Confused, Search and Dispel chances: every glimpse since a hider
last hid, a missed Search or Dispel or an attack made from hiding, brings seekers nearer,
`EXPOSURE_STEP`, and a default plan brings the surest finder it has); every engine applies them, so
an archer is an archer in every fight style. Scouting names each trait with its counter. Genin get
traits from their specialty (`companionTraits`).

## Recipes

- **Add gear:** add a `GearDef` (`kind` weapon/armour/focus with its shape, level or boosts, `rank`,
  cost) to the pack's `gear` and list it at a `gear` place (a smith, an outfitter); `unique` pieces
  are never listed.
- **Add a fight tool:** add a `ToolDef` to `shared/tools.ts` (or a pack's own list) with an
  existing `effect` and list it in a gear place's `toolIds`. A new effect goes in
  `COMBAT_ITEM_EFFECTS` with its rule in `rules/items.ts`; every engine must offer it.
