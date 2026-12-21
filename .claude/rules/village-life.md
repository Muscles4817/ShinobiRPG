---
paths:
  - "src/game/village.ts"
  - "src/game/bar.ts"
  - "src/game/onsen.ts"
  - "src/game/dice.ts"
  - "src/game/merchants.ts"
  - "src/game/home/**"
  - "src/game/fieldBook/**"
  - "src/systems/housing/**"
  - "src/systems/collections/**"
  - "src/content/village.ts"
  - "src/content/leisure.ts"
  - "src/content/homes.ts"
  - "src/content/fieldBook.ts"
  - "src/content/shared/furnishings.ts"
  - "src/content/shared/fieldBook.ts"
  - "src/content/validateHomes.ts"
  - "src/content/validateLeisure.ts"
  - "src/content/validateVillage.ts"
  - "src/content/packs/*/village.ts"
  - "src/content/packs/*/homes.ts"
  - "src/content/packs/*/leisure.ts"
  - "src/game/views/village.ts"
  - "src/game/views/tavern.ts"
  - "src/game/views/onsen.ts"
  - "src/game/views/home*.ts"
  - "src/game/views/fieldBook*.ts"
---

# Village life, homes and the field book

## Decisions (their numbers are kept)

19. **Village life is derived from the calendar.** `game/village.ts` decides what is open
    (`hours` on places and stalls; closed ones say when they open), today's festival (cheaper
    market, warmer talks), the gossip (`rumoursToday`: a job's rumour goes round the day
    before `newPostingsTomorrow` posts it) and tonight's sight, which only an awakened
    bloodline can follow. Like the board it hashes the seed and day, never the Rng; only
    `village.lastSightDay` is stored. Festivals can bring their own `stalls`, which
    `stallsHere` sets up in the market on the day. Dinner invites (`hostDinner`) cook a
    recipe for two in the evening; they count as the day's time with that person and are worth
    more for their `favouriteRecipeId`. Night-only places are `tavern` places (a bar: an
    izakaya, a teahouse, a gambling house) with `hours`; people's schedules bring regulars in
    at night, a round (`buyRound`) warms everyone inside once a night, and the counter hears
    more gossip (`rumoursOverheard`). **Off duty is where bonds are made**
    (`docs/design/village-places-plan.md`): a drink with one of the crowd (`drinkWith`,
    `game/bar.ts`) or a soak beside someone at an `onsen` (`soak`, `game/onsen.ts`) is the
    day's time with them, like a talk or a dinner, worth what their traits make of its tone
    (`game/people/together.ts`: you pick the drink's tone; a soak is quiet). A bar's
    `pastimes` are scenes, and one with a `game` is played: **chō-han** (`playDice`,
    `game/dice.ts`), a stake on the cup coming up even or odd, the house taking a cut of a
    win, a few rounds a night; the cups hash the seed, day and round (never the Rng), so
    perception can sometimes hear one settle before you bet. A soak costs
    ryo and a slot, gives energy and some health, and leaves you `soaked` (warm through: a
    `ModifierSpec` that `spendTime` clears at the day's end, like the meal); one a day, and
    the baths close at night (validated).
32. **Homes are a ladder you furnish** (`docs/design/home-plan.md`, `game/home/`). A pack's
    `homes` (`HomeDef`: rent and/or price, `needs`, spots, rooms) are let at a `lettings` place;
    you start in your rented room (or your clan's) with `FIRST_HOME_SPOTS`. The housing slice
    keeps `homeId`, owned `furniture`, what is `placed` in each spot, the garden's `beds` and a
    `guestId`; moving (`moveHome`) keeps your furniture. A piece (`FurnishingDef`) does one thing,
    read at one hook while you are at home (`comforts`: sleep, nap, study, guests; decor is
    comfort only), and comfort warms dinners at home. The finest pieces are gifts from close
    friends (`giftsGiven`, a happening), once each: who has given is kept (`housing.givers`), so a
    bond that dips and recovers gives nothing more. A gift is handed over if they can find you,
    else left at your door (`housing.doorstep`) and found when you are next home. Rooms: a garden (`GardenCrop` from seed), a yard
    (cheaper drills) and a guest room (the guest is home every evening). The keepsake shelf is
    read from memories, rival wins and ranks, never stored.
33. **The field book collects what you find** (`docs/design/field-book-plan.md`,
    `game/fieldBook/`). The `fieldBook` slice (`systems/collections`) keeps counts: catches (the
    longest, measured from `IngredientDef.length` by hash, never the Rng), finds, sights followed,
    foes fought and beaten, and pages rewarded; it is written at the action that causes it
    (`fieldBook/record.ts`). The pages are read from content (every spot's fish, every wild find,
    every recipe, every sight; foes you've met or a report named; every place you can stand in,
    filled from the `atlas`), so a new fish, sight or place is a new slot with no code. Empty
    slots give a hint (where and when, the sight as unseen, a place's kind and the roads that
    reach it), never the name. A full page leaves its `content.fieldBook` reward once (`noteFieldBook` in
    `dispatch`): a furnishing only it gives, and a keepsake on the shelf. New entries make one
    line on the day's sheet.

## Recipes

- **Add a home or a piece of furniture:** a `HomeDef` in the pack's `homes.ts` (rent and/or
  price, `needs`, spots, rooms; a yard needs `yardTrainingIds`, a garden `beds`; `lockedReason`
  until it is playable) listed at a `lettings` place's `homeIds`; a `FurnishingDef` in
  `shared/furnishings.ts` with one `effect` (a new kind is a case in `comforts`), listed at a
  lettings place's `furnishingIds` unless it has no `cost` (a gift). Validated in
  `validateHomes.ts`.
- **Add to the field book:** a fish on a fishing spot needs a `length` (validated); a wild find,
  a recipe or a night sight needs nothing more: its slot appears with a hint read from where it
  is. A page's reward is in `shared/fieldBook.ts` (a furnishing with no cost, and a keepsake);
  a new page is a `FIELD_BOOK_PAGES` id with a case in `pageCount`, its entries and its seal.
- **Add a bar or hot water:** a `tavern` place (`keeper`, `foodIds`, `roundCost`, `cupCost`,
  evening/night `hours`, optional `pastimes` with unique ids) or an `onsen` place (`keeper`,
  `waters` spring or bathhouse, `soakCost`, `hours` without night), validated in
  `validateLeisure.ts`. Put people in it through their schedules; a town with no residents
  needs one (a `homeLocationId` regular) or the room stays empty. Not every town gets one:
  see `docs/design/village-places-plan.md` for which fit where.
- **Add village life:** rumours (`missionId` for a job hint, `personId` for gossip), night
  sights (with a small stat `reward`) and festivals (season, day, `marketPrices`,
  `bondBonus`, optional `stalls` of festival-only food) go in the pack's `village`. Give a
  person a `favouriteRecipeId` to make dinner with them special. Give shops and stalls `hours` if they close.
  Validation checks references, real dates and that nothing is never open.
