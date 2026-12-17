---
paths:
  - "src/game/journey*.ts"
  - "src/game/atlas.ts"
  - "src/game/trips.ts"
  - "src/game/greetings.ts"
  - "src/game/hunt.ts"
  - "src/game/leave.ts"
  - "src/game/walking.ts"
  - "src/game/exercises.ts"
  - "src/game/ventures.ts"
  - "src/game/footing.ts"
  - "src/game/mapStyle.ts"
  - "src/systems/travel/**"
  - "src/game/views/journey*.ts"
  - "src/game/views/travel*.ts"
  - "src/game/views/venture.ts"
  - "src/ui/screens/scenes/journey/**"
  - "src/ui/screens/places/PlacePage.tsx"
  - "src/content/atlas.ts"
  - "src/content/deepWilds.ts"
  - "src/content/exercises.ts"
  - "src/content/shared/deepWilds.ts"
  - "src/content/shared/exercises.ts"
  - "src/content/shared/wilds.ts"
  - "src/content/validateWorld.ts"
  - "src/content/validateRoutes.ts"
  - "src/content/validateLocationKinds.ts"
  - "src/content/validateGreetings.ts"
  - "src/content/packs/*/atlas.ts"
  - "src/content/packs/*/routes.ts"
  - "src/content/packs/*/world.ts"
  - "src/content/packs/*/deepWilds.ts"
---

# Places, the world and travel

## Decisions (their numbers are kept)

10. **Places decide what you can do.** Location → places (`PlaceDef`, discriminated by `kind`).
    Actions check the current location offers them (`placeHere`). Each place kind has its own
    view model and page.
26. **Travel is a journey along routes, on leave** (`docs/design/world-plan.md`). A pack's
    `routes` join its locations (legs of days through road-event regions, a `danger`, a
    passage `cost`); `systems/travel` finds the quickest open way (a road through a place still
    locked is closed, as is one whose `needs` you don't meet: a rank, a world mark, or walking
    on water or trees, asked only of `canWalk` in `game/walking.ts`). Setting out (`travel`) starts a mission run carrying a `journey` plan, so
    the road plays as on a job (`game/journeys.ts`: a leg per stretch, a camp between, road
    events); `quick` hurries on until a road event needs a choice. A trip takes the screen as a
    **journey** (`docs/design/journeys-plan.md`): the road on the map (`views/journeyView.ts`,
    `ui/screens/scenes/journey/`), your seal walking each leg as it is done, what the road
    brings held back until the seal gets there, and on arrival the trip kept as `journeyEnd`
    for the place's title card until you walk in (`leaveJourney`; like a finished fight, it
    never blocks play). The map is framed on the road; its lines keep their weight at any zoom
    (`--map-zoom`). Where a stretch ends at a place that offers it, the trip **stops**
    (`game/journeyStops.ts`, a `stop` stage, `journeyStop`): a town's inn for the night in place
    of the camp, a landmark's `sight` (validated on every open one), a day in wild country
    foraging its finds, or walking on; a trip chooses its stops when planned (`plannedStops`),
    and a hurried one stops only at landmarks you've never been to. **The map is found**
    (`game/atlas.ts`, the `atlas` slice): a place is on it when it is `famous`, heard of (one
    road from home at the start, a road from anywhere you arrive, the towns a trip is planned
    through, where a job ends) or been to; the Travel tab, its map and `travel` know only those,
    and a place heard of but never been to is drawn faint. Away from home you sleep at
    an `inn`; a friend may come along (`game/trips.ts`, a `companion` crew, found at your
    lodging), you may turn back at a camp, and coming home shows what the village did while
    you were away; people who live in a town (`homeLocationId`) are met there, its festivals
    (`FestivalDef.locationId`) are held there, and the village's street talk stays at home. A
    town may hold something against you (`LocationDef.greetings`, `game/greetings.ts`): the
    village you come from, a summoning contract you hold or an awakened bloodline (a dormant one
    shows nothing), wary or cold. While it holds, the
    town's market, shops, inn, bar, baths and hospital charge you more (`townPrice`), its people
    warm to you more slowly wherever you meet them (`townWarmth`, read in `warmed`), and the
    village screen says so; two grudges stack. A grudge may also `shut` the gates until the
    village remembers a world mark (`gateRefusal`, read by `travel`): you can't travel there,
    but a job may still take you (`endsAt`), and that is how the gates come to open. A grudge
    may also `hunt` you (`game/hunt.ts`) on its roads' regions, unless you are there on orders
    (`onOrders`, an arc act based in the town): a hidden meter (`GameState.hunt`) that each night
    in the town warms and each day out of its reach cools. A hunted trip carries it on its
    `JourneyPlan.hunt` as a `hidden` thread, asks on each hunted stretch how you travel and how
    you sleep (answers 0 to 2 closer, one careful, at a cost in energy), and past a line drawn
    for the trip the hunters find you; after them the trail starts again near cold.
    **Leave is strict** (`game/leave.ts`, the `leave` slice): a genin goes only on the pass
    their sensei signs at the weekly lesson, by safe roads (the quickest safe way, where there
    is one); a chūnin spends a season's days of leave; a jōnin comes and goes; going home never
    needs leave, and jobs need none. Walking on water or up trees is a **control exercise**
    mastered (`docs/design/milestone3-plan.md`): `ExerciseDef`s practised at training places
    (`practise`, `game/exercises.ts`), some started by your sensei at a lesson; mastering one is
    a breakthrough, and `canWalk` (`game/walking.ts`) is the only place that reads it for roads.

## Recipes

- **Add a location:** add a `LocationDef` (`famous` if everyone knows it from the start, else it
  is found: heard of on the roads, through jobs, or by arriving) with a `kind` (village, city, town, wild or landmark:
  what it must have once open, validated in `validateLocationKinds.ts`, and its mark on the map;
  wild country and landmarks keep a `camp` place, where `makeCamp` sleeps you under the sky on
  supper from your pack, and never an inn), a backdrop, a `map` point (and a `label` side if its name would
  run into a neighbour's) and places, and a `RouteDef` to it in
  the pack's `routes` (legs of days through road-event regions, a `danger`, any passage `cost`,
  and for a road not everyone may walk, `needs` and a `name` to say it by;
  `systems/travel` finds the quickest open way, validated so every location has a road). Give
  it `greetings` if it holds where you come from, a contract or a bloodline against you, and `shut` gates
  that open on a world mark a job leaves (validated in `validateGreetings.ts`). Leave `lockedReason` set until it is playable; the Travel tab shows it as coming soon, and no road
  passes through it.
  A road may `trail` through bends so it follows the land. The country itself is the pack's
  `atlas` (`content/atlas.ts`: coastlines, the home country, borders, rivers, names, in map
  units; validated on the map), drawn on the Travel tab in the player's `settings.mapStyle`
  (washi chart, lantern night or sumi-e brush: `game/mapStyle.ts`, inks set per style in CSS).
- **Add a control exercise:** an `ExerciseDef` (grade, pace, energy, `startedBy: 'sensei'` with a
  `start` line if the sensei begins it, an optional `walk` surface, a `limitBonus`, practice and
  fall lines) in `shared/exercises.ts` or a pack's own list, offered at a training place's
  `exerciseIds` (validated).
- **Add wild country to go into:** a `DeepWildsDef` in `content/shared/deepWilds.ts` (a biome,
  each depth's day going in and coming back, finding the way on, coming out) opens a `venture`
  from every `wilds` place of that biome (`game/ventures.ts`: a run of your own, a day a depth,
  a way-finding check before the deep and the heart, a camp each night to turn back at). What a
  day holds is its depth region's road events (`deepRegion`: `woods-heart`), in
  `shared/road/deepWilds*.ts`; every depth keeps one for every season (validated), and each pack
  names the missing-nin hiding in the deep (`packs/<id>/deepWilds.ts`). Past the edge, leave is as for a trip
  (`ventureLeaveBlocker`: a genin's pass, a chūnin's days); the heart is for chūnin, and a
  venture ending badly costs no standing (`ownRun`).
- **Add a wild place:** a `wilds` `PlaceDef` with a `biome`, `finds` and optional fishing
  `spots` (reuse the shared lists in `shared/wilds.ts` where the country is the same).
- **Add a place kind:** add a variant to `PlaceDef`, its references to `validateWorld`, a view
  model in `game/views/`, a page in `ui/screens/places/` and a case in `PlacePage` (the
  compiler lists every switch you missed).
