# CLAUDE.md

Guidance for anyone (human or AI) changing this codebase. Read it before writing code.
Rules marked **(enforced)** fail CI if broken; the rest are enforced in review.

## What this is

**Shinobi RPG** — a text-based shinobi life-sim RPG. It is a **desktop game first**: a deep game
sold as a paid desktop release (only the `original` pack ships in it), built as an offline-first
web app that also plays in full on a phone. Original setting: Tōrōgakure, the Village Hidden Among
Lanterns. Stack: TypeScript (strict), React, Vite, vite-plugin-pwa, Vitest.

Roadmap (milestones): **1. vertical slice** (done) → **2. people & relationships** (done) → 3. progression (ranks, elements, spirits) → 4. world & travel → 5. branching paths (rogue / Kage)
→ 6. depth. Combat has settled on Plan & Watch; other styles are shelved (see decision 16).

The game ships **content packs** (whole settings). `naruto` is a fan pack for personal play;
`original` is the game's own world and the only one a public release may contain.

## Commands

```bash
npm run dev            # local dev server
npm run check          # EVERYTHING CI runs: typecheck, lint, format, arch, test, build
npm test               # unit + integration + UI smoke tests
npm run arch           # module-boundary check (dependency-cruiser)
npm run check:release  # release build without fan packs, verified free of fan names
npm run format         # auto-format with Prettier
npm run desktop:dev    # the desktop app (Electron) on the Vite dev server
npm run desktop:start  # the desktop app on the release build
npm run desktop:dist   # package the desktop app from the release build (docs/desktop.md)
npm run mobile:sync    # phone app: checked release build copied into android/ and ios/
npm run mobile:android # open the Android project in Android Studio (mobile:ios: Xcode)
```

Run `npm run check` before every commit. Nothing merges unless it is green.

## Architecture

```
src/
  core/       Game-agnostic utilities: seeded Rng, Result, math. Knows nothing about the game.
  systems/    Self-contained domain modules. Pure functions over their own slice of state.
    time/ stats/ vitals/ wallet/ housing/ techniques/ missions/ combat/ standing/ journal/
    modifiers/ profile/ bonds/ inventory/ cooking/ travel/ collections/
  content/    Content schema, validation and the pack registry.
    packs/<id>/   One complete setting: locations, places, techniques, missions, text…
  game/       Composition layer: GameState, player actions, mission flow, save/load, view models.
  platform/   Device adapters: where the save, settings and editor stores live (browser storage,
              or a native shell's files through a StorageBackend; chooseStores picks at boot).
  ui/         React. theme/ (tokens), art/ (SVG icons & backdrops), audio/ (synth & music), components/, screens/.
  main.tsx    App composition root: picks platform adapters and the game context.
electron/     The desktop app's shell (Electron main process and preload; its own tsconfig, built
              to electron/dist). Serves the release build from app://game, keeps each slot as a
              file in the app's data folder; the page reaches it only through window.shinobiNative
              (platform/electronBackend.ts). Its code never imports src/. See docs/desktop.md.
android/ ios/ Phone app (Capacitor): generated native projects, committed; they ship only the
              release build (capacitor.config.ts `webDir: dist-release`). See docs/mobile.md.
```

### Dependency rules (enforced by `npm run arch`)

```
ui ──► game ──► content ──► systems ──► core
```

- `core` imports nothing from the project.
- `systems/*` import only `core` and **other systems' `index.ts`** — never their internals,
  never `content`, `game`, `ui`, or React.
- `content` imports only system public APIs (for types). It is data, not logic.
- `game` imports systems via their `index.ts`, plus `content` and `core`. Never `ui`/`platform`/React —
  the whole game must run headless (tests prove this).
- `ui` imports **only `@/game`** (its `index.ts`). Never systems or content directly.
- `platform` imports only `@/game`'s public API.
- No circular imports. No orphan modules.

### Key design decisions

1. **State is one immutable, JSON-serialisable `GameState`** (`src/game/state.ts`). Each field is a
   slice owned by one system. Never mutate; return new objects.
2. **All change goes through `dispatch(state, action, ctx)`.** Player verbs are a discriminated
   union (`GameAction`); each has a handler with `check` (why not? — pure) and `perform`.
   The UI uses `blockerFor` to disable buttons with a reason. A verb that runs another goes
   through `performChecked` (`actions/compose.ts`), its own check asking the other's; a bare
   `.perform(` anywhere else in `game/` is a lint error **(enforced)**. **What the world does to
   you is a happening** (`game/happenings/`, `docs/design/happenings-plan.md`): a rival's
   challenge, a friend's gift, a ceremony, a day's healing. Each is an entry in one ordered list
   (around each action, `aroundActions.ts`; as time passes in `spendTime`, `timePassing.ts`, with
   a cadence: every stretch, once on a new day, or each day that ended) that declares its
   **needs** (`free`, `atHome`, `offDuty`, or `with` a person) and what happens **otherwise**
   (told which need failed: hold, lapse, or a different telling). The sequencer is the only place
   needs are asked, so a happening never tests where you are itself; the list's order is the
   order things happen in, pinned by a test, and `happenings.test.ts` keeps a month away from
   home free of anything that needs you there. **What happened is a fact** (`game/facts/`): a
   typed record written where the change is made, read by happenings, the day's sheet and your
   sensei (who settles a day by the `atHand` slots noted as it passed, never by where you stand
   at midnight), so nothing is found out by comparing states or reading words.
3. **Determinism.** Randomness only via the `Rng` passed into `perform`; its state is stored
   in `GameState.rngState`. Same state + action ⇒ same result. `Math.random`/`Date.now` are
   lint errors **(enforced)**.
4. **Dependency injection via `GameContext`** (`src/game/context.ts`): content and the combat
   engine are injected, so tests can substitute them.
5. **Combat is behind a contract** (`src/systems/combat/contract.ts`). The game builds a
   `CombatSetup` and reads a `CombatOutcome`; the UI renders a generic `CombatView`; saves hold
   an opaque `CombatState`. Only the engine looks inside its own state. A setup has
   `allies` (teammates on team missions) who fight by a `stance` and take only the `orders`
   the game says your bonds have earned (`game/people/teamOrders.ts`); a fight's purpose (mission,
   spar) is game state (`people.sparringWith`), never the engine's concern. The player's
   choice is a `CombatChoice` (option id + optional target); the view may add `range`,
   `prompt`, `meters` and per-combatant `intent` (a foe's telegraphed next move, and only that; a dazed foe's says it loses the turn) `known` (the cards you know they hold, said apart from it) and `distance` (a foe's from you, your side's from the foe each faces), and options say their `kind` so one fight
   screen can lay out any engine. The fight is **told as events** (`CombatView.story`,
   `storyContract.ts`, `docs/design/event-stream-plan.md`): an ordered list of lines (`told`,
   each with whose turn it was, whom it names, its chips, the defences that reacted and whose,
   and why it went as it did, of whom) and the changes between them (`stand` where everyone stands
   as a stretch opens, `join`, `health` with its cause and by whom, `pools`, `status`, `fall`,
   `leave`), recorded where the values are set; folding them in order (`foldStory`) gives the
   fight as it stands at every point, and every reader (the watch screen, the plan screen's strip
   and advice, the log, sounds, the fight record) reads their fields, never the words. An engine may also `inspect` a fight (`CombatInspection`: each
   fighter as it holds them, the decision log of a traced fight, the rest of its state, as plain
   data) for debugging only; the game keeps the last fight whole as it is fought (`fightRecord/`,
   `noteFight`, a happening after each action: every event in order, everyone after each step, the fight laid open
   at its start and end), never in saves, and versus bouts are traced so it holds every choice
   with its reasons (`Decision.reasons`, never empty, written by the rule that weighed them: a
   plan's slot verdicts, a thinker's rule beneath its look and the look's values, a crowded cast's
   options, a defence rethought between rounds with its scores). After a bout it downloads as one JSON file (`fightRecordFile`).
6. **The UI renders view models** (`src/game/views/`), not raw state. Activity lists are
   `ActionOption`s that already carry the `GameAction` to dispatch and the blocker reason.
7. **Content is data, validated by tests.** Unique ids, resolvable references, reachable
   activities and sane numbers are checked for every pack in `content.test.ts`, so a typo fails
   CI rather than crashing on a phone.
8. **No setting names in code.** Every name, place and line of setting-specific text comes
   from the active `ContentPack` (`SettingText` covers engine wording such as sleep and hospital
   lines). Code may reference ids only through content, never hard-code `'konohagakure'`.
9. **A save belongs to one pack.** `GameState.packId` is fixed at creation; the context is
   built from it on load. Ids are only unique within a pack.
10. **Places decide what you can do.** Location → places (`PlaceDef`, discriminated by `kind`).
    Actions check the current location offers them (`placeHere`). Each place kind has its own
    view model and page.
11. **Identity is modifiers.** Clan, talent, traits, build, upbringing, class standing and
    chakra nature each declare a `ModifierSpec`; `characterModifiers` (`game/profile.ts`) multiplies them into one
    `Modifiers` value that training growth, study speed and hunger read. A new kind of identity
    (bloodline stage, gear, a sensei's teaching) is another spec, not new branches in actions.
    Option cards show `describeSpec` output, so what the player is told is what the code does.
    **Talent is aptitude**: a hidden multiplier per stat (`character.aptitude`, 0 = never),
    rolled at creation (`game/aptitude.ts`; clan `arts`, talent floors, clan and talent growth
    as tilts) and found out by training (`aptitudeKnown`). All growth goes through
    `growCharacter` (`game/growth.ts`): base × solo efficiency by grade × aptitude × modifiers
    (× a teacher); hard-work traits set a `soloEfficiencyFloor`. Players see reads, never numbers.
    **Talent is also a limit** (`systems/stats/limits.ts`): each stat has a kind (speed and
    reserves are born, strength is the frame's, the rest are trained) and aptitude sets how far
    it can go; growth eases near the limit and trickles past it (`PAST_LIMIT_TRICKLE`), teachers
    included. Only a `limitBonus` moves a limit: a build, or a **breakthrough**
    (`game/breakthroughs.ts`, stored in `character.breakthroughs` by source, once each; a
    promotion deepens reserves, and the Gates or an awakening are the same kind of thing). Strength
    above the build's `comfortStrength` lowers the speed limit (bulk). The stat sheet says, in
    words, when a stat whose talent you've read is near or at its limit (`naturalLimits`).
12. **Character creation is the opening scene.** The academy break-in collects a
    `CreationDraft`; `draftProblems` validates it and `createNewGame` builds the first state.
    The break-in roll is seeded, so the scene and the game agree on the outcome. Creation keeps
    **development** (how trained you are at graduation) apart from **talent** (how fast and far
    you can go). The **academy file** (`systems/profile/academyFile.ts`) is early training bought
    with development points (`development.ts`: steps of +2, dearer as a stat climbs; most may
    take a stat to a solid D, the best of the year a few to C), known **gifts and flaws**
    (`gifts.ts`: laid over the hidden roll and known from day one; a flaw gives points back) and
    when you bloomed (trade a gift for training or back). **Class standing**
    (`systems/profile/standing.ts`: dead last to genius, or fate, read from the seed as your file
    says it) is the one creation choice that isn't a trade-off: it is the difficulty. It sets the
    file's budgets, the band the hidden talent is rolled in (`TalentShape` in `game/aptitude.ts`;
    your best-graded arts are never a hole) and, at the bottom, a hard-work floor so solo training
    keeps paying through C. The **upbringing** (`UpbringingDef`) adds early training, and a clan
    child's must go into the clan's arts first (`focus`), so no clan child graduates with nothing
    in them; the **build** (`BuildDef`) is the frame. Quick picks (`archetypes.ts`) fill the file
    as a kind of student and follow later changes until it is edited by hand (`creationDraft.ts`).
    `game/student.ts` turns a file into graduation stats for the player and generated classmates
    alike. A year's generated classmates include a varying number of **clan children**
    (`people/yearClans.ts`, from the seed: none in a thin year, several in a strong one), raised
    in their clan like a clan-born player; graduation day reads out the year's **honours**
    (`views/classHonours.ts`: the year in order by real standing, your place kept in your
    standing's band, top of the year, the clear best in each art, honours by trait, dead last,
    and how strong a year it was) before the teams. Academy grades are a reading of the starting arts (`gradesFor`), never chosen. **Techniques taught** (`game/creationTechniques.ts`, a page of the file) are chosen: beside
    the academy's basics and the clan's starting arts, a few the start village's academy rack (and
    a clan child's clan) teaches steadily at the file's grades, as many as the standing allows
    (`StandingInfo.techniques`: one at the bottom, three for the genius); a file that never
    chose gets the academy's starter in each best art, then that art's rack. Chakra
    **nature is found, not picked** (`game/nature.ts`): read from the seed at creation (a clan's
    nature most of the time) and hidden (`natureKnown`) until the chakra paper scene that follows
    team assignment (`testChakraPaper`). Until then it counts in fights only: no study bonus, no
    nature techniques, no sensei can see it. **Special notes** (`TalentDef`) stack: each is
    weighed major, minor or a flaw, the standing sets the room (`STANDING_INFO.notes`; a flaw
    makes room for a minor note, `systems/profile/notes.ts`), and there is no other cap: a full
    file is an easier game. Notes may be one-sided (`TalentDef.aptitude` fixes a stat, 0 =
    never). **Habits** (`QuirkDef`) are free and tilt how fast people of the traits they name
    warm to you (`warmed`). The file is **read back** in words before the essay
    (`views/fileReadBack.ts`: how hard the road looks, what comes easy and hard). The pacing bench
    (`src/test/pacing/standing.test.ts`) checks the spread and that the dead last can climb.
13. **People are data, wherever they come from.** Authored people (`PersonDef`) live in the
    pack; generated genin are built from the pack's name pools by `game/people/generator.ts`
    and stored in `GameState.people.generated` in the same shape, so every view and action
    treats them alike (look people up with `findPerson`, never `content.people` alone).
    Schedules place people at places in their home location by time slot: the start village,
    or a town they live in (`homeLocationId`, only `shinobi` and `villager` roles; `villagers`
    keeps them off your village's crews, teams and dinner table). Bonds (points,
    stages, tone reactions) are the `bonds` system; who reacts how comes from trait tastes.
    Clans live in **compounds** (`docs/design/compounds-plan.md`): a `compound` place per clan
    behind one `quarter` card in the clan's village (`ClanDef.village`; the start village's
    clans alone are born into, `homeClans`), entered by an outsider only as the clan's `outsiders` stance
    allows (welcoming, reserved, guarded: the bond needed with anyone of the clan by day; bonded
    at night; `game/compounds.ts`), and someone home behind a shut gate can't be talked to. The
    village screen's Who's here shows only people you know out and about.
    A person's **profile** (`views/personSheet.ts`) is one paper sheet that grows with the bond:
    a stranger's shows who they are, a read of them and what the next stage opens
    (`views/bondPath.ts`, read from the rules that open it); an acquaintance's (or a teammate's)
    adds their day, what they can do and are growing into (`views/personFacts.ts`), what they'll
    teach you and a genin's growth since the academy; tastes come with friendship.
14. **Scenes are derived from state.** `activeScene` decides what takes over the screen
    (fight › encounter › mission or journey › conversation › team assignment › chakra paper ›
    the sensei's first meeting). Anything that must happen before
    normal play (like team assignment) is a scene plus a `busyReason`, not UI-only logic.
15. **People have real stats and a rank; peers grow on their own.** (The old rule, companions
    derived from your mission record, is retired.) Every `PersonDef` has a `rank` and `stats`
    (authored with `statLine`; on the scale, any grade at any rank) and may have an `aptitude`;
    generated genin get theirs at generation from the save's seed. Genin train every day
    (`game/people/regimen.ts`) through the same growth formula as you, caught up lazily per day
    like the board (`peopleGrown` in `game/people/progress.ts`, hashing the seed, never the
    Rng) into `people.progress` (stats plus `lastGrownDay`); your teammates also get your
    sensei's weekly lesson, and a spar trains your partner too. Fights and scouting read
    `personStats`. **Training with people** (`trainWith`, at a training place where they are):
    anyone ranked shinobi offers the stats they are ahead of you in, grown by the teacher rule
    (`systems/stats/teaching.ts`, the grade gap) × their rank and quirk (`game/people/
teachingFactor.ts`). A `TeacherProfile` on the `PersonDef` sets quirk, steering (they pick
    the stat until a bond stage), signature `teaches` (taught only once the teacher can do them
    at their current grades), sessions a week and a templated price
    (bond, ryo, a finished mission, a favour done in conversation, or `all` of them;
    `game/people/price.ts`); without one, defaults by rank apply. Sessions are counted per
    teacher per week (`people.taught`). Your sensei is the special case: no price, comes to the
    training ground for you by day, once a week, and the session is the lesson card.
16. **Fight styles are engines; Plan & Watch is the canonical one.** `GameContext.engines` lists
    every engine on offer, and today that is Plan & Watch (`plan-v1`) alone, so the fight-style
    picker is hidden. Classic (`engines/duel/`) and Deck (`engines/deck/`) are **shelved**: their
    code and tests stay and must keep passing, but they aren't offered, and new traits, tools and
    verbs need not reach them ("every engine" below means Plan & Watch). Tests that need a
    shelved engine inject it into the context. `settings.combatStyle` picks the one that starts
    new fights and `engineFor` routes to it. A fight in progress always continues in the engine
    whose id is in its `CombatState`, even a shelved one (`GameContext.shelvedEngines` keeps
    Classic routable for saves made mid-fight in it). What the player sets up in a style (Plan & Watch cards) comes
    back as an opaque `CombatOutcome.plan`, is kept in `settings.combatPlans` by engine id, and is
    handed to that engine's next fight as `CombatSetup.plan` (`startFight`); the engine validates it. The newer engines share `systems/combat/rules/` (range
    bands and reach, the elemental cycle, damage and resist formulas, the common `Body`), so
    styles differ in decisions, not maths. Bloodlines reach combat as perks, for you and anyone born to the clan alike (`insight`, which reads foes: every card they hold, and a Search that mostly finds the hidden, `INSIGHT_SEARCH`, never a certainty; only eyes that see everything see the hidden outright, `seesTheHidden`; an awakened bloodline's `kekkeiGenkai.perks` add `foresight`, which slips, counters and sees techniques coming more often and adapts between rounds as a foe does, and `mimicry`, which copies a technique watched into the kit and plan, and `all-seeing`, eyes that see everything at once but nothing ahead: no illusion takes hold of them, no clone fools them, their seals and drains close the chakra points more surely, and they have one blind spot a sharp foe finds after a few rounds, where no ready defence rises: `rules/eyes.ts`, `plan/blindSpot.ts`, `plan/mimicry.ts`). Eyes that see it coming (`foresight`) slip more than anyone else can (`SEEING_AVOID_MAX`), read every attack clearly for Evade, keep up with a faster body a little longer (`SEEING_PACE`) and see through illusions most of all. Perks may be **veiled** (`CombatantSetup.veiled`, `PersonArsenal.veiled`: a transplanted eye under a headband, `rules/veil.ts`, `plan/veil.ts`): no use until uncovered, a moment's work as a turn begins (no turn spent, no slot), against a match, an illusionist or a fight turning, and paid in chakra every exchange (`EYE_UPKEEP`) until it closes again. **Set-ups** (`docs/design/defence-plan.md` 4.3): a `lethal` technique (a lightning blade) on a target who can't see its user (hidden) or can't move (dazed or held) goes through a guard and hits to kill (`rules/lethal.ts`, `LETHAL_SCALE`); held, it can't be slipped, and unseen it is slipped far less often (`UNSEEN_SLIP`); a hold cast from hiding is shaken off less often (`HIDDEN_HOLD_RESIST`); and a mind that reads the fight, with a conceal, a hold and a killing blow in its kit, fights a match by hide, hold, finish from the kit, no slot (`plan/setups.ts`). **The player's plan is theirs**: the kit never plays itself for the player (no set-up, ladder step or summoner's call they didn't slot; `kitPlay` in `plan/priority.ts`) unless they only watch, and their default plan slots those moves where they can see them (`plan/kitSlots.ts`); a turn of theirs that plays something they never slotted (a blow improvised, a look round with no one in sight) is stamped with why (`Play.offPlan`, the told line's `offPlan`). **Who plans the round** is the player's choice too (`plan/whoPlans.ts`, `plan/drafting.ts`, `docs/design/combat-ai-plan.md` Part 9): their list (every slot theirs; "Ask for a plan" fills the empty ones), plan then edit (the mind drafts each round around the slots they set, a reason on each drafted slot, any slot changed becoming theirs) or orders (an order to the draft and cards never to use, the list folded away); moving up keeps every slot as theirs, and the level, order, pins and forbids carry over with the plan (`planningMemory.ts`). A fight has a **ground**
    (`CombatSetup.ground`, `rules/ground.ts`: arena, forest, town, room, lake, desert; arena when
    unset): the distances it has room for (a room has no far), cover for hiding, far attacks lost
    among trees or walls (or, in the desert's heat haze, by everyone), elements it feeds or
    starves, and footing (on a lake only water-walkers keep theirs). In
    a room an area catches its user's own side. Walking on water or trees reaches a fight as a
    perk (`game/footing.ts`: what you've mastered, chūnin and up, deadly foes). A **nature** is an affinity, never a shield: it strengthens
    techniques of its own element, and elements meet only where techniques meet (`rules/elements.ts`):
    an elemental wall (a substitution with an element) holds against an element it overpowers and
    breaks under one that overpowers it, and an elemental attack aimed at someone about to throw one
    back is met in a **clash** (`plan/clash.ts`: if they see it and are quick enough), the
    overpowering element carrying through; between even elements the clearly stronger technique.
    Every pair of foes keeps a **distance** of its own (`plan/distance.ts`,
    `docs/design/range-per-foe-plan.md`): a pair with none stands at the fight's `range`, where
    everyone starts; ask a pair with `distanceBetween` and a fighter (their distance to the foe
    they face, the nearest) with `bandOf`, never `range` for one fighter's sake. Movement moves
    only the pairs it concerns (`plan/pairMoves.ts`, `pairsMoved`): a step, an entry or a knock
    the mover and their foe (going back, clear of every nearer foe, each of whom may keep pace;
    in on a guarded back-row foe, past the front row too), a wide area its maker and whom it
    caught, a vast blast everyone; a summons or shadow clone joins where its caller stands
    (`joinedBeside`), and a step in on a foe someone else is fighting up close is sure.
    Each side stands in a front and a back **row** (`rules/rows.ts`, placed by kit or
    `CombatantSetup.row`): a blow up close can't reach the back row while the front stands;
    throws, longer-reach techniques and area effects can. **Whether a fighter can use a card on a
    target** has one answer, the gate (`plan/gate.ts`, `canTarget`): the means (`meansMissing`: a
    blade art or a blade counter needs a blade in hand), the reach in that fighter's hands across
    that pair's distance (`fitsBand` at `distanceBetween`, with the kit's and an entry's way in,
    `attacksFrom`), the line (`canHit`, the rows) and the fit (`fitsTarget`). Every chooser asks
    it (a slot's aim, instinct's, the aid to a held friend, the kit's set-up and hold, a hold-off
    shot, a cover stepping in, a shadow clone taking the blow), a card is playable at all when it
    reaches someone (`reachesAnyone`), and resolution asks again as the card is played
    (`turnedBack`): an attack it refuses is told and kept as a `breach`, which the benches hold
    to none (`storyCheck.ts`). Ask the gate, never `bandOf` or the rows alone, for whom a card
    can reach; `bandOf` is only where a fighter stands for what they slot.
    **Health is 100 for every human-sized body** (`MAX_HEALTH`); creatures scale it with
    `EnemyDef.healthScale`. A body may be bred bigger (**size**, `rules/size.ts`:
    `ClanDef.size`, `EnemyDef.size` → `CombatantSetup.size`; small, human, large, huge): more
    health (scaled by the engine and reported back on the human scale, `plan/sizing.ts`) and
    toughness, slipping less, and a weight that helps a step in and shrugs off more of a hold-off's
    hit. An empower may `grow` its user for as long as it holds (Expansion), and a
    huge body's fists reach mid. Damage comes from the **gap** between attacker power and defender
    defence (`rules/damage.ts`: a ratio of ratings, narrow variance), so equals trade the same
    blows at every grade and each grade of difference is decisive. **Whether an attack
    reaches** is one avoid roll for every attack, technique or plain blow
    (`rules/avoidance.ts`, `plan/avoid.ts`, `docs/design/hittability-plan.md`): a read (eyes
    and wits against the attacker's speed and skill; hand signs give a technique away more than
    a fist), the defender's avoid rating against how fast it arrives (speed with perception;
    a genjutsu is noticed, willpower with perception), a stance (anyone slips some, a ready Dodge
    many more), accuracy and an area's size (wide hard to get clear of, vast impossible).
    **Counters are slotted** (`rules/counters.ts`, `plan/counter.ts`): an action that spends the
    turn waiting for one kind of attack, read from its tags (`rules/tags/approach.ts`): a blow or
    grab up close bare-handed, a blade with a blade in hand, thrown steel, eyes to look away
    from. The first such attack is read (eyes and wits against speed and skill, a committed attack
    easier): cleanly, it is stopped and answered (harder for a committed attack); late, turned
    aside; wrong, it lands and they are `exposed`, no defence up until their next turn. A
    technique meets it as it is used (`plan/techniqueCounters.ts`), whole. A mind that reads the
    fight waits to counter only what its read of a foe's cues is sure of, and only something
    worth a turn (`plan/counterRead.ts`). Riposte techniques (the `counter` verb) stay their own.
    **Defence can be committed to** (`rules/commitment.ts`, `plan/commitment.ts`): Evade and
    Brace are actions, slotted like any other and paid in breath, that spend the turn on not
    being hit and hold until the fighter's next turn: Evade adds a large stance to every avoid
    roll and lifts its ceiling (`EVADE_MAX`), Brace guards every physical blow far harder
    (`BRACE_LETS`, a flurry's later blows too; a break goes through it) and makes a pin, daze
    or knock take hold less often. They stack on the ready defence; breath is the clock, so a
    turtle loses to an equal, slowly (`src/test/bench/defenceBench.test.ts`). An evader's **read**
    decides where Evade goes (`evadeFocus`): a clear read saves it for the attack that would take
    `DANGER_SHARE` of their health and lets ordinary blows meet the ready defence, a blind one
    spreads it thin over everything. **Pace** (`rules/pace.ts`): a body's attack (a blow, a
    taijutsu or kenjutsu technique) from someone far faster than the defender's avoid rating
    outpaces them, from `OUTPACE_FROM` times it, and past `OUTPACE_FULL` nothing slips it; only a
    swap escapes. A foe who reads the
    fight and is far outclassed takes cover some turns on instinct (`plan/shelter.ts`). Facing a
    **killer** (a gate open, or a killing blow announced, whose blow could end them), a mind that
    reads the fight plays for time unless it would fell the killer first (`plan/survival.ts`): a
    hold on them, Evade or a step back while it keeps their pace, else a Brace that would hold;
    a set-up comes first, the player's own plan stays theirs (the plan screen names who could end
    them), and a Brace or an Evade shows as plainly as a defence kept (`seenDefence`). A hit
    that lands is not yet a hold: each condition rolls against its verb's resist (a pin against
    what breaks a hold of its art: strength, chakra control or willpower; a daze against poise;
    a seal against chakra control; `conditionResist`). Then guard and counter (taijutsu,
    strength) in `rules/defence.ts`: everyone guards against physical attacks, a blow meeting
    toughness or, where it is better, a blend with hand-to-hand guard (`physicalDefence` in
    `rules/damage.ts`), and a ready Guard catches much more; toughness
    is stamina (plus `armoured` kit), and toughness and will both blend in the fighter's best art
    (`SKILL_DEFENCE_SHARE`: skill defends, so specialists of a grade don't one-shot each other).
    **No hit has a ceiling** (`docs/design/defence-plan.md`): a hit takes what the gap says, and
    the chip shows what it took (`taken` in `plan/wound.ts`), so a blow far beyond a body ends
    the fight; what stands between a fighter and that is what they do about it. A daze costs the target their
    next turn and leaves them open (no dodge, a finisher target, though a Guard still works);
    afterwards they are steady for an exchange (`canDaze`), so dazes can't be chained. A plan is
    **actions** per distance, three to six by intellect grade (`slotLimit`: E–D 3, C 4, B–A 5, S 6):
    techniques, tools, Search, Dispel, Evade, Brace and Gather. Defences and footwork take no slot
    (`plan/readiness.ts`): each distance keeps **one defence** ready (Guard, Dodge, Dodge clear or a
    substitution; never stacked: a Dodge is a choice, staying in reach or, with Dodge clear,
    springing back a distance for breath, `plan/leap.ts`, where a light attack's thrower can likely
    follow and a heavy one's can't; a heavy attack is easier to slip with a ready Dodge, a light one
    harder, `plan/weight.ts`) that reacts on its own (a **spin**, a substitution that `spins`
    like Palm Rotation, turns aside every hit and hold it meets for chakra each time (`spinCost`: less the finer
    its user's control) instead of
    swapping out of one a round, kept ready ahead of a plain swap; only illusions and an empty
    tank get past it: `plan/footwork.ts`), and a plan may say where to **fight at**:
    the fighter steps towards it first (after an emergency slot), and a step still costs the turn
    (`plan/stepping.ts`) and leaves them unable to set a Guard that exchange
    (`plan/steps.ts`). At mid and far a plan may **hold off** with kunai, a volley of shuriken or
    a wounding technique (`plan/zoning.ts`, `rules/zoning.ts`): whoever steps in on a holder who
    hasn't acted yet meets that shot instead of the step's own contest (aim against speed, areas
    far harder to get through, a vast one impossible, and short of vast never certain), spending
    the holder's turn, and the fire is told as the holder's (with why it worked). **A hit isn't a
    stop** (`plan/holdOffShot.ts`): the closer takes a light one and keeps coming, and only a hit
    that took a sixth of a human body's health (more for a bigger one, `stopsCloser` in
    `rules/size.ts`), held, dazed or threw them back keeps them off. Thrown steel is aimed by the
    weapon art (`throwPower`), and a technique that throws steel by hand (`rules/throws.ts`: delivery thrown, a body art, no element) hits and arrives by the throw, whatever art it is filed under: a single blade across the far gap almost never meets someone short
    of a far better thrower (`FAR_BLADE_PENALTY`); shuriken (a `volley` tool, `plan/arms.ts`: light
    blows each slipped alone, and they run out) meet them far more often (`VOLLEY_AIM`), and a
    graduate starts with two handfuls. A fighter making for a distance readies the
    charge first (an empower, clones) and goes in with an **entry** where they have one (a technique
    that moves them in to strike, `isEntry` in `plan/stepping.ts`), which meets a hold-off as a step
    does (`charge` in `plan/steps.ts`), unless it is `guarded` (a body rolled into a ball): its user
    comes in braced and rolls on through the shot. Clones on the closer's side (theirs or a teammate's) run
    ahead and may draw the shot (`plan/screening.ts`: solid ones as often as they'd take a hit,
    illusions half that; an area bursts them all), clones crowding round a fighter help their
    step, and a hit heavy enough tears through the clone it strikes into its maker with half its force (`carriesThrough`).
    Clones come in **kinds** (`rules/verbs/cloneKinds.ts`: illusion, water, wind, earth,
    lightning, fire, shadow; named on the clone effect or following the technique's element),
    each with its blow, its upkeep paid every exchange (`plan/cloneUpkeep.ts`: clones the maker
    can't pay for fade) and its trick: earth may stand a hit and rebuilds, lightning shocks a
    blow that bursts it up close, wind screens a charge best, fire feeds itself. **Shadow clones**
    are fighters (`rules/shadowClones.ts`, `plan/shadows.ts`): a technique that only makes solid
    clones of no element costs its maker a tenth of their tank for each body (`SHADOW_BODY_SHARE`),
    then splits what is left evenly with them, and each comes in on the
    maker's side with the maker's body and kit, its own turn and a plan of its own, popping at the
    first hit that lands and going with its maker if the maker falls; a few stand at once
    (`SHADOW_BODIES_MAX`), the rest a crowd of decoys, and an attack aimed at the maker may go into
    a clone instead (`misleadChance`: more clones, sharper eyes, insight). A shadow clone thinks with its maker's
    mind, so one mind's illusion takes a target once an exchange: another of its bodies casting at
    a target it has already sunk an illusion into adds nothing (`plan/oneNightmare.ts`). A technique that wounds
    as it makes clones (a clone body blow) keeps them as decoys. Without one, they step home only when nothing slotted does anything
    there, else throw a plain blow (never slotted). Foes play
    their default plan by priority, as the player does, as often as their judgement keeps them to
    it, and instinct otherwise (`plan/judgement.ts`: intellect grade sets plan adherence, whether
    they read you in the moment, how hard instinct leans on a read, and how soon they adapt); a default plan keeps its best attack, brings a Search against a foe that
    hides, leads with a pure hold when every foe outclasses its owner's best art and a teammate
    still has a matchup worth fighting (`plan/roles.ts`: set them up rather than trade head-on), and a fighter makes for their home. **What kind of fighter someone is** is read once, from their kit, by one model (`plan/fighterModel.ts`): every wounding card weighed by what it does against an equal (`cardWorth`, every effect, never a first effect's power, never crowding) and only as far as a full tank pays for it, giving their **lean** (where the kit's attacks mostly reach: zoning reads it), their **home** (the lean, unless their worth is clearly elsewhere: movement, a default plan's `keepAt`, keep-trying, team stances, the mind's identity and the planner read it), their signature cards and their finishers. Fighters **read** each
    other (`reads.ts`: defences seen per distance, attacks by style, public to opponents); foes
    put it to use (`adapt.ts`): an attack that `beats` your seen defence comes first, a blow
    that walks into a seen Counter is held back, and between rounds, after enough attacks (`adaptsAfter`),
    a foe keeps the defence that best meets what you throw, by the table of what meets each style
    blended with how each defence it kept has fared (`rethink.ts`, `noteFared`: the share of each
    attack's harm the defence that reacted stopped, written where it is decided, the table
    calibrated by the records so an untried defence isn't favoured, and a change only for one
    clearly better, `CHANGE_MARGIN`); a spin is its own kind of defence, worth only what its
    chakra pays for. Foes fight as a **team** when one of
    them reads a fight in the moment (`plan/foeTeam.ts`): stances like your teammates' (the
    sturdiest front-row foe covers the frailest back-row one, back-row casters with holds
    support, the rest press) and a `foeMark` on whoever on your side would fall soonest. A technique leaned on is read: past its first uses, a foe who reads the fight reads it
    more easily each time, and a mind that reads the fight reaches less for one played turns
    running and changes up a slotted attack against such a foe (`rules/familiarity.ts`). Left to their judgement, foes and
    teammates go for whoever is most worth it (`plan/targeting.ts`: the harm they do over the hits
    they'd take to fall), and a mind that reads the fight keeps chakra for its finisher
    (`plan/pacing.ts`: the best-worth wounding card it can still cast, never a reserve more than its tank can hold beside the card, so no art is locked out for good; a decision held back names the finisher and the reserve). A **body move** (plain taijutsu or a plain kenjutsu weapon form: no element,
    no Gate, nothing `moulded`) costs **breath**, not chakra (`rules/breath.ts`: a pool set by stamina, a little back each exchange,
    shown as a meter), so it is thrown under a seal and after chakra runs dry; ask `effortOf`
    (`plan/effort.ts` in the engine) for any cost, never `chakraCost` alone. A trained fighter's
    strike is their **style** (`plan/repertoire.ts`): a repertoire of body moves in the art they
    strike in (taijutsu bare-handed, kenjutsu forms with a weapon in hand; as many as their grade in
    it holds; the player's chosen on the Jutsu tab, `techniques.repertoire`, else their best), one
    slot in a default plan, and when it plays it becomes the move that suits the moment by feel
    (the art with wits): the hardest for a novice, what beats a seen defence for a better
    feel, a change-up before a foe who reads the fight has it read; a choice, never a roll.
    Untrained bodies keep the plain blow or cut. A strike may open a **chain**
    (`rules/chains.ts`, `plan/chaining.ts`): two body moves of one art from grade C in it, three from A, thrown
    in one turn, each only while the last landed (it hurt, dazed or pinned them, and no Counter hurt
    its thrower) and only if it reaches where the last left the fight (a knock to mid needs a move
    that reaches or rushes in); the setups are what the fight already does (a daze leaves them
    open, a pin hard to slip). The player builds theirs on the Jutsu tab (`techniques.chains`,
    checked by `chainProblem` before they are kept); otherwise they are built from the moves known. A full tank doubles every 10 points of reserves (`maxChakra`, `systems/vitals`), so deep wells dwarf ordinary ones. A technique costs **what it does, never its rank** (`rules/worth.ts`,
    `chakraWorth`, `docs/design/combat-ai-plan.md` Part 13c): each effect's power by what its verb
    does to a fight (a turn taken from the target worth more than harm), more for a sure or lethal
    one, and steeply more for the ground it covers (`AREA_REACH`: small ×2, wide ×4, vast ×12), so
    a vast blast costs more than most people hold; an authored `chakraCost` may ask more, never
    less, and control takes up to a third off (`chakraCost` in `rules/body.ts`). A plain body move
    still pays breath, a moulded one (a kick wrapped in wind) chakra. Chakra ebbs and flows
    (`rules/chakra.ts`): each exchange gives back a little, a little more for each doubling of the tank (never a share of it,
    `REGEN_PER_DOUBLING`). **Gather** (`rules/gather.ts`,
    `plan/gather.ts`) is an action that spends the turn drawing back a fifth of the fighter's
    chakra and a share of their breath, and leaves them open until their next turn (they slip
    far less, and only a Guard of the ready defences comes up); a foe whose attacks are out of
    reach of what it has left gathers on instinct (`plan/resting.ts`), seldom up close when it
    reads the fight. Holds are fought, not waited out (`rules/escape.ts`, `plan/struggle.ts`): a pin
    keeps its `grip` (how strongly it was cast, what breaks it), the held struggle against it at
    the end of each exchange, and a teammate may spend their turn pulling them free (the player's
    teammates always; otherwise a mind that reads the fight). A `channelled` pin keeps its
    caster's turns and hands on it, is far harder to break while they hold it (a teammate goes
    for the caster instead), and breaks when they are hurt or dazed, freeing its target of it and
    its seal (`plan/holding.ts`). Healing is ninjutsu with chakra control; chakra control
    breaks illusions and shortens confusion (`rules/conditions.ts`). **An illusion is a contest
    of control** (Part 13c): its caster lands it with genjutsu and chakra control, and its
    target fights it with will and their own control (`ILLUSION_CONTROL_SHARE` in
    `rules/verbs/use.ts`, `avoidRating`); a target **braced** for one (they have seen this foe
    cast one, they Brace, or they keep a Dispel to hand) shakes it off far more often, by their
    control against the art (`plan/braced.ts`); a lasting illusion (a confusion, a binding) is
    **kept up**, costing its caster `UPKEEP_SHARE` of the technique each exchange until they can't
    pay or fall, and a body of a shared mind caught in one is shaken loose by another of the mind
    as the exchange ends (`plan/illusions.ts`). Perception at least a
    foe's names the technique they telegraph. Beside the telegraph, in shadow until it takes its place, is
    your **read from cues** (`plan/mind/cues/`, `CombatantView.cueRead`): what a readied card gives
    off (body, hands, chakra, stillness, eyes, its form), what you see of it (your perception
    against the foe's concealment, by hash), and what you make of it, a kind of move with how sure
    you are, a technique named only when its form was seen and known to you, and an unfamiliar one
    described by what was clearly seen. The player's fighter **reads** the fight as they live it: as it opens
    (`plan/fighterReads.ts`: a blade in hand, armour, a big body, a foe off their footing, and for
    sharper eyes who is quicker or hits harder) and after each round (`plan/roundReads.ts`: a foe
    caught unready and hurt, the worse of it going to you, a foe winded or running dry, a habit of
    theirs or one of yours they have read); perception sets how many and how surely they are said,
    intellect how much a round tells, and each is a `readLine` the plan screen lists as what you
    noticed (`views/noticed.ts`). The bench (`src/test/bench`) asserts the
    lethality targets (equals fight two to three rounds and win about half) and the content bench
    (`freshCharacterBench.ts`) a fresh character's real fights: against an AI copy, the genin of
    their year and D-rank foes; retune the named constants there, not by eye.
    Every number has a frame of reference (`docs/design/stat-model-plan.md`): values run 0–60, and
    `statTier` grades one E–S (S from 40), read by kind (`STAT_READING`, `statTierOf`): a skill
    (the arts and chakra control) against the ordinary shinobi of each rank (E genin, D good
    genin, C chūnin, B jōnin, A good jōnin, S elite: an average, never a cap), the body against
    real athletes (world class at A; beyond human, S, comes from techniques that boost it), the
    mind as individual. And
    `fightingPower` rates a whole stat line; `game/scouting.ts` reads an opponent against you
    (threat, fighting style, and with sharp eyes their standout stats) for fights, sparring
    partners and mission notices, from the same stats the fight uses.
    **Foes think ahead** in every fight (`mind/planner/`, `withThinking`; in a bout only watched,
    your side too, and anyone thinking plays what they announce, `byIntent`): before every
    exchange they play their options out in the engine and keep the move they'd make anyway unless
    a plan clearly beats it (`docs/design/research/planner-foes.md`). How a thinking fighter
    chooses is the search, never a rule for a situation (see the structural rules). A fight's steps are played in a Web
    Worker off the page's thread (`ui/fight/useThinking.ts`, `dispatchAlone` rebuilding the
    context from the state). Tests and the pipeline play every fight by instinct (the test
    runner's engines, `defaultEngines`; a bench's own setups, `CombatSetup.instinct` through
    `src/test/bench/minds.ts`): thinking is run locally with `npm run test:thinking`, never in the
    pipeline, and what it shows is kept in `docs/design/research/thinking-foes-findings.md`.
    **Up close, hand signs can be broken**: a technique that needs them (read from its art and
    rank, `signsOf`) is a contest against an able foe within reach, lost seals coming apart
    (`plan/closeQuarters.ts`, flags on the fighter from `plan/trialShape.ts`; an able crowder is
    one up, steady, free, not going still and seeing them, `canCrowd`). For a mind that reads the
    fight, `cardWorth` counts only the share of a cast its seals would survive (`crowdShare`, the
    caster's reckoning of `castShare`), so its plans, announcements and planner see the risk, and a
    crowder who broke its seals is reckoned likelier to again, by a bounded margin (`crowdedOut`,
    `feltCrowding`). Wary of a crowder, such a mind plays the best of the cards it slotted at that
    distance (its plan, not the whole kit) by worth after each one's own risk (a heal at what it
    mends; any other non-attack lasts, and counts `LASTING`, twice, the best other card slotted
    there) and steps back only when the room is worth more (`plan/crowding.ts`). A fighter with the `teleport` perk (the Flying Thunder God)
    blinks once a round in place of the footwork their turn chose (a step, a move, an entry's way
    in), sure and spending no turn (`plan/blink.ts`). Versus sets where a bout starts
    (`VERSUS_STARTS`, `CombatOpening.range`). A new rule may be play-tested in versus before it is
    adopted (as these were, through a `CombatSetup.experiments` field that is gone while nothing
    is on trial). Adopted from Phase B (`docs/design/combat-ai-plan.md` Part 13b): a taijutsu
    fighter's step that reaches close carries
    a light blow as they land (`RUSH_SCALE` of a strike, once any trap there has sprung; a ready
    substitution isn't spent on it: `plan/closeQuarters.ts`, `plan/steps.ts`), and a body caught in
    a wide blast may keep its feet, on the maker's art and strength against its own strength, more
    surely braced or bigger (`plan/standing.ts`). A small area (no `size`) moves no one; only wide
    and vast blasts throw the fight apart (`plan/blast.ts`). And the far gap is a long way
    (`plan/farGap.ts`): a step between mid and far is a harder contest both ways.
    A fight is lost when the player falls, as on a job; a versus bout is fought **to the last**
    (`CombatSetup.toTheLast`): lost only once no one on the player's side still fights.
    Fighters also have a **kit**: `CombatTrait`s (archer, brawler, illusionist, armoured,
    swift, pack, coward, spirit) on `EnemyDef.traits` → `CombatantSetup.traits`. What they
    mean lives once in `rules/kit.ts` (reach, which a technique that names its own reach overrides, `namesReach`, so an archer's senbon still fly up close; `kitDamageScale` by `AttackKind`, pack, coward)
    and `rules/conditions.ts` (Hidden and Confused, Search and Dispel chances: every glimpse since a
    hider last hid, a missed Search or Dispel or an attack made from hiding, brings seekers nearer,
    `EXPOSURE_STEP`, and a default plan brings the surest finder it has); every engine
    applies them, so an archer is an archer in every fight style. Scouting names each trait
    with its counter. Genin get traits from their specialty (`companionTraits`).
    Some fighters bring more than one body (**retinues**, `docs/design/retinue-plan.md`). By
    default a companion is just one more fighter on their side, by its own judgement, fighting
    on if they fall; it hits no harder for being theirs (combination techniques and what a bond
    unlocks are earned). A retinue is a real advantage, never balanced away. A foe's
    `EnemyDef.retinue` is expanded by `enemyParty`; each body has
    a `tell` (open, kept, hidden) that sets how likely a glance is to see it before the fight
    (`game/retinueSight.ts`: perception, by hash, never certain short of open), and scouting
    rates a foe with what it sees (`opponentPower`, `partyPower`). The player may have a
    **companion** (`systems/companions`, `game/companions/`): a bonded creature of a
    `CompanionKindDef` (temperament bred, stray or wild: how fast it bonds and how late it takes
    orders), born to a clan (`ClanDef.companion`), a stray won over in the village
    (`befriendStray`, drawn from the seed and day), a wild one tracked over days in a wild place of
    its biome (`trackWild`, `game/companions/wild.ts`; perception raises the odds), a kennel's pup
    (`VetFields.pups`, `takePup`: a gift to a close friend of the vet) or an animal a job rescues
    (`reward.companionKindId`: it waits at the vet until you take it; one companion at a time, so
    a vet also rehomes yours, `rehomeCompanion`). **Its body grows with time, its skills with
    training** (`systems/companions/growth.ts`, `game/companions/body.ts`): a kind's `body` is an
    adult strength, speed, stamina and perception and the days a pup takes to grow into them; each
    animal's genes roll that body (a kennel line never below its kind, a stray rougher), each day
    grows it (half when hungry, not at all starving), and nothing passes its ceiling (a dog is
    never as strong as a bear). Strength, speed and stamina are never drilled; skills are, by the
    handler rule (`trainCompanion`: how you handle it, not your own grades). It arrives as old as
    its way of coming (`ARRIVES_AT`: a kennel or rescued pup small, a stray or wild one grown); a
    pup is too young to fight and stays home. Its light routine is caught up each morning like
    peers', it fights beside you in every mission fight (never a spar: those are one against
    one), and takes stance and then card orders only as the bond opens them (`ordersOpen`); the
    bond grows from a game, a proper meal and the day's first training, and drifts on scraps alone.
    **The bond opens its arts** (`game/companions/arts.ts`): a kind's `techniques` open at bond
    stages (`shared/beastTechniques.ts`: kinds' own, never learned by people), the deeper ones
    (`handler`) only once a clinic's handler teaches them (`VetFields.handling`, `handlerTeach`);
    one is half of a combination with the academy's Pincer Strike; and at close friends it takes
    a crew job's checks in its kind's `roles` when its nose is best (`checkHand`). Handlers drill
    it better than you (`handlerSession`, their `quality` over yours), and handling lore bought
    far from home (`companionLore`, a gear place's `loreIds`) makes your own sessions count more.
    **Summons** are called bodies (`CombatantSetup.calls`, the `summon` verb naming a call;
    `engines/plan/summons.ts`): they join their caller's front row mid-fight with a plan of their
    own (`summonPlans.ts`), the caller pays any blood price and chakra upkeep every exchange, and
    they go home unpaid, beaten or when the caller falls (`CombatOutcome.summons`); one hurt to
    `BROKEN_SHARE` goes before it falls and won't answer again that fight, and a caller who reads
    the fight sends one home hurt first (`SAVED_SHARE`) or lets the smallest go to spare chakra
    (`UPKEEP_HORIZON`). A call that is `present` (Pain's Paths, `SummonDef.present`) already stands
    beside its caller as the fight begins, placed as a summoning places it, with no turn spent
    (`plan/present.ts`). A kit that calls more than one summon fights **by summoning**
    (`plan/calling.ts`): calls take no plan slot; against anyone strong the whole style at once,
    otherwise only what the fight shows they need (read as a ladder's step is, `climbReasons`):
    the biggest body when outmatched or hurt, else the cheapest that answers; a killer's answer
    (a set-up, or playing for time) comes before any call, and a mind that reads the fight goes
    still only where the stillness would hold (`plan/stillness.ts`: each foe's worst attack on a
    still body), hiding first or fighting on where it wouldn't. A `mount` covers its caller
    and carries a still rider clear (`plan/riding.ts`); `perch` summons (the sage toads) land on
    the caller's shoulders, not the field (`plan/perching.ts`). **Sage Mode** is the `sage`
    ladder: an empower that is `still` is meditated into (a turn open, as if gathering; it opens
    as the next turn begins unless a real hurt broke it, `plan/meditation.ts`), costs the body
    nothing and runs out (`ladderHolds`) unless perched toads renew it; a technique may
    `needsCalls` (summons out). Authored fighters call summons through `arsenal.summons`. The player
    holds one **contract** at a time (`systems/contracts`, `GameState.contract`, a pack's
    `ContractDef`s), signed through a job (`reward.contractId`) or a teacher
    (`TeacherProfile.contract`, `signContract`); summons answer from the standing stage they ask,
    if you carry their offering, and ride into mission fights (`game/contracts/summons.ts`);
    how they fare moves your standing with the clan, as does an offering it likes left at home
    once a day (`makeOffering`, `game/contracts/keeping.ts`). Breaking a contract
    (`breakContract`) frees you to sign another, and its clan never takes you back
    (`GameState.brokenContracts`). Foes summon too (`EnemyDef.summons`, from a contract of the
    pack, with a `tell` read like a retinue's: `summonsSeen`). Nothing is locked by rank: the
    price is the lock. **Puppets** are called like summons (`PersonArsenal.puppets`,
    `game/puppets.ts`) but **driven** (`rules/puppets.ts`, `plan/puppets.ts`): the frame brings
    its body and how far it was built to go in each art (blades, seals fitted for a little
    ninjutsu or genjutsu, a human puppet's art kept from life), and its master the rest: each art
    and its speed only as far as their chakra control works the threads, and their mind. Control
    sets how many puppets are up at once (`threadsHeld`), and while any are, the master's hands
    make no hand signs but the scrolls and the threads. A master dazed, pinned, sealed or hit for
    a quarter of their health leaves their puppets slack (no turn, no defence); insects that
    land on a puppet climb its threads to its master; eyes that see everything see the threads
    too, and a hit they land on a puppet cuts them (it hangs slack, and its master spends a turn
    from the next exchange casting fresh ones, moving it again only the exchange after); a slack
    puppet holds no line, so the back row behind it is open; a puppet has no mind for an illusion; a
    `worn` puppet (a shell) takes the blows aimed at its master while it stands, though an area
    or an illusion still reaches them. **Shared minds** (`mindContract.ts`, `rules/minds.ts`,
    `plan/sharedMind.ts`, `plan/oneMind.ts`): fighters of one side with the same
    `CombatantSetup.mind` (or a call that is `shared`, of its caller's mind) think with the
    sharpest of them, aim at their side's mark as one, and watch each other's backs (nothing
    strikes one unseen while another of the mind stands in sight). A mind's `source` stands off
    the field in the back row, hidden and harder to find than its illusions (`SOURCE_DISTANCE`):
    only a Search, a sense or eyes that see everything find it (a Dispel doesn't), it takes no
    turns, its fall takes every body down, and with every body down it gives up. A fighter with
    the `raises` perk brings a body of its mind that fell this exchange back up at the end of it
    (`RAISED_SHARE`, for `RAISE_COST_SHARE` of its chakra, a glimpse of a hidden raiser), unless a
    seal was on the body as it fell. A body of its caller's mind never goes home hurt, and a
    summoner calls such bodies at once against anyone strong (`plan/calling.ts`): a contract's
    `SummonDef.shared` (the fan pack's Reanimation, a contract only Orochimaru keeps), or a foe
    who `drives` its retinue from off the field (`EnemyDef.drives`: the source of its retinue's
    mind, `enemyParty`; the original pack's mask-keeper). **Your puppets** (`systems/puppets`, `GameState.puppetry`,
    `game/puppetry/`): learning a technique that unseals one of the pack's puppets gives you that
    puppet (`notePuppetsLearned`, a happening); each rides into mission fights as whole as it is
    and a broken one stays home (`withYourPuppets`); each comes home as whole as it ended the
    fight (`CombatOutcome.summonHealth`), beaten is broken, never lost; and it is mended at your
    bench at home (`mendPuppet`), a share a session for materials, more by your **craft**, a
    skill of its own that grows with the work. Puppets are also **built** at that bench
    (`game/puppetry/bench.ts`, `systems/puppets/build.ts`): a frame your craft can manage, its
    slots filled with mechanisms (each a technique the puppet fights with) and lots of a material
    bought by the lot where a shop's `materialIds` sells it (`content/shared/puppetry.ts`, the
    same in every pack), then days of work, one session a day; what comes out is as good as the
    hands and the wood together (`builtValue`: your craft reaches only so far past itself, each
    material only so far, the frame no further than it was designed), it gets its own generated
    unsealing card (`game/puppetry/built.ts`), and it may be rebuilt for half the materials and
    days, and named. A slot may hold a **fitted seal** in place of a mechanism (`game/puppetry/seals.ts`:
    a ninjutsu or genjutsu technique of yours, asking your fūinjutsu at its rank and going in the
    puppet a grade below it, `sealCap`). A puppet-maker's **workshop** (a place's `puppetBench`,
    `game/puppetry/workshop.ts`, never in a home village) mends twice as fast and builds a frame a
    craft grade past yours. You keep `KEEP_LIMIT` puppets, more in a home with the room
    (`HomeDef.puppets`, `puppetRoom`). A **hive** is a pool, not a body (`CombatantSetup.swarm`,
    `swarmContract.ts`: a strain's qualities graded 1 to 5 (speed, bite, toughness, brood, size,
    senses), its species' gifts 1 to 3 (chakra drain, camouflage, glow, blinding, venom) and
    what it fears, a count and a cap; each read once in `rules/swarms.ts`,
    `engines/plan/swarm.ts`): techniques with a `swarmCost` spend insects (a fighter without a
    hive pays chakra alone), a swarm technique that reaches a foe leaves insects settled on them
    that draw their chakra into the host and keep them from hiding until they drop off or a
    feared element burns them off, areas and feared elements kill insects in the host's hive
    (and foes and teammates reckon that in when they pick an attack and a target, `plan/worth.ts`,
    `plan/targeting.ts`),
    a hive helps its host find the hidden, and `CombatOutcome.swarm` reports how many came home. Your
    hive is kept between fights (`systems/hives`, `GameState.hive`, `game/hives/`): a child of a
    clan with a `hive` (`ClanDef.hive`, a pack's `StrainDef`s) is born with one, giving it a
    quarter, half or most of their chakra for good (`hiveShare` on the creation draft); the
    share comes off max chakra wherever chakra is reckoned (`chakraBody`, `ChakraBody.chakraGiven`
    in `systems/vitals`) and sets how many insects the body keeps; what came home from a fight
    is what the hive holds, and each day it breeds back (fast at home, slow away, slower hungry).
    People of a hive clan fight with a full one. Hives are **crossbred**
    (`systems/hives/crossing.ts`, `game/hives/breeding.ts`): a host searches a wild place for its
    biome's insects (`seekInsects`, a pack's wild `StrainDef`s), keeps them in jars at home,
    studies a jar until it is understood (`studyJar`) and crosses it in (`crossJar`). The brood
    hatches days later by luck drawn from the seed and day: its stability (kinship of the parents
    and how many crosses deep they are) decides how far qualities stray, whether gifts pass, and
    whether it fails or throws back. Bred strains are kept on the hive (`Hive.bred`) as
    `StrainSheet`s beside the pack's, and the host names them (`nameStrain`). A body born
    outside a hive clan can take one later through the clan's **rite** (`ClanHive.rite`,
    `game/hives/rite.ts`, known rites in `GameState.rites`): lent by the clan's archive
    (`CompoundFields.keepsRite`) to a jōnin its head trusts, found on a job (`reward.hiveRite`)
    or taught by someone of the clan (`PersonDef.hiveRite`); taken at home (`takeHive`) at the
    same three shares, with a first brood that breeds up and days abed (a `rite` injury).
    **Dust** is a pool its user commands (`CombatantSetup.dust`, `dustContract.ts`: a kind's
    weight, hold and draw graded 1 to 5, its gifts (cutting, blinding), its banes and the grounds
    it is drawn on; read once in `rules/dust.ts`, `engines/plan/dust.ts`): a technique's
    `dustCost` spends it and its `dustDraw` pulls it up first, in full on a ground that holds
    it; a dust attack arrives at the dust's own pace (`dustPace`), never its master's skill, so a
    quick fighter slips it however strong its master; a little gathers back each exchange where the
    ground holds it (`regathered`); heavy dust hits harder but arrives slower and helps a Guard, a firm hold grips pins
    harder, a bane scatters it, and `CombatOutcome.dust` reports what is left. Kinds are shared
    content (`content/shared/dusts.ts`, `DustDef`). An automatic shield is never dust's: it
    belongs to where the power came from (a beast, a spirit), and reaches a fight as the
    `shield` perk (`rules/shield.ts`, `plan/shield.ts`; an arsenal's `perks`, a foe's
    `dust.shield`): dust rises on its own against a hit that would land, after the ready
    defence, at a pace heavy dust slows, so a fast enough attacker outruns it; it keeps out what
    it holds (a break half), paid in dust, stops a hold, seal or drain whole when it rises, and
    never meets an illusion. Your dust is kept between fights
    (`systems/dusts`, `GameState.dust`, `game/dust/`): a child of a clan with a `dust`
    (`ClanDef.dust`) is born with a full store, as much as their vessel holds (`DustDef.carried`,
    or the clan's `vessel`; a fighter's `dustVessel`, a foe's `dust.vessel`), never their
    chakra; what came
    back from a fight is what the store holds, and each day dust the ground gives (sand, ash)
    gathers back, quickly at home, while dust no ground gives (iron sand, gold, glass) never
    comes back on its own: it is made at home for materials and an afternoon (`makeDust`,
    `DustDef.making`) or bought by the batch where a smith sells it (`buyDust`, a gear place's
    `dustIds`; `game/dust/supply.ts`). People of a dust clan, and versus fighters whose arsenal
    names one (`PersonArsenal.dust`), fight with a full store. Outside a dust clan the only way in
    is an **S-rank scroll** a job hands over (`reward.dustScroll`, `GameState.dustScrolls`,
    `game/dust/scrolls.ts`): read at home a day at a time with chakra control at B, and mastered
    it gives a first batch and teaches its kind's techniques (`DustDef.techniqueIds`); a body
    commands one kind of dust at a time. Foes carry them too (`EnemyDef.hive`, `dust`: full,
    with a `tell` read like a retinue's, `poolsSeen`: a hive in the body `hidden`, a gourd
    `open`); a read and the client's report name what they carry and what undoes it
    (`game/scoutingPools.ts`). A companion is cared for
    (`systems/companions/care.ts`, `game/companions/`): a meal a day (scraps, its kind's `diet`,
    a favourite found by feeding), a game by its tastes, training together as its teacher at a
    training ground; hunger weakens it and a starved stray leaves; its health carries between
    fights (`CombatOutcome.allies`), and knocked down it is laid up until mended, sooner at a
    `vet` place or with medicine.
    **Preparation** happens before the fight: fight tools (`ToolDef`, sold by the piece at
    `gear` places' `toolIds`, kept in `inventory.tools`; a graduate starts with the pack's
    `startingTools`) ride in as `CombatantSetup.items`;
    what they do lives once in `rules/items.ts`, every engine offers them, and
    `CombatOutcome.items` writes back what's left (`afterPouch`). A mission notice shows only
    the threat until you buy the client's report (`buyIntel`, `board.intel`), which names every
    foe and their tricks.
17. **The jobs board rotates.** Most jobs are postings that stay up a few days; `standing`
    jobs (patrols) are always there, once a day; jobs above your record are never shown, not
    even sealed. Postings come from `hashUnit(seed, day, id)` (`game/board.ts`), so the board
    is reproducible and catches up lazily without consuming the game's Rng. Tests that take a
    specific job use `postEverything` (the default `newGame` fixture does).
18. **Gear counts in fights; meals count for a day.** Equipped gear (`inventory` system,
    `game/gear.ts`) never adds to stats: it rides in as `CombatantSetup.gear` (`gearContract.ts`)
    and changes the cards (a blade's cut, needed for kenjutsu, harder than a fist, first to
    strike up close unless a foe's hands are well clear of it, open to counters in an unskilled
    hand, and in the way of hand signs short of far: `rules/blades.ts`; knuckles; thrown steel and senbon;
    armour levels that trade protection for speed, eased by strength; a focus that sharpens a
    verb or art), with the rules once in `rules/weapons.ts`, `armour.ts`, `focus.ts`. **Gear is
    always known in a fight**: a fighter with none has empty hands (`bodyFrom` sets `{}`), never
    "armed as their kit suggests", and the game arms everyone it sets up (`game/carried.ts`,
    `armedFor`): what their kit names (`PersonArsenal.gearIds`, a foe's `carries`, a kit
    addition's `gear`), and in an empty hand the pack's plain weapon of the kind their arts need
    (`issuedWeapon`, the cheapest D-rank one the start village sells, as the academy issues a
    graduate a blade). Validation holds every fighter to a weapon that can work all their arts
    (`validateMeans.ts`). A blade art's attack reaches as far as the weapon held, the same reach as
    its plain cut (`rules/reach.ts`, `reachIn`: a sword up close, a spear or a chain at mid too),
    unless it names its own (a leap, a dash, a cut run on past the tip, thrown steel), which
    replaces the weapon's, never adds to it; a blade's
    guard or parry is ready at any distance; ask `reachIn` with the fighter, and `reachOf` only where there is
    none (a sheet, the finder). Every hit
    has a **hit type** (`rules/hits.ts`: blunt, cut, pierce, raw chakra, an element, or mind,
    which nothing stops; a weapon's from its class, else read from the attack's kind), and armour
    meets each type its own way (`LEVEL_RULES`: a light vest stops small thrown steel, plate
    turns blades and conducts lightning); **cast armour** is the `shroud` verb (`rules/shrouds.ts`,
    `plan/shrouds.ts`: lightning, sand, earth or chakra, laid over anything worn, paid in chakra
    each exchange; lightning quickens and yields to wind, sand wears away by its integrity, earth
    splits under lightning). A weapon
    has a **class** (`WEAPON_CLASSES`: light blade, sword, greatsword, polearm, fan, chain, staff,
    blunt, knuckles, throwing, senbon; its shape for the rules is `shapeOf`), and each class
    handles its own way (`rules/weaponClasses.ts`: weight, speed in the hand, the guard it gives,
    and reach: a polearm or chain strikes at mid as well, `strikeReach`); several `blades` in hand
    strike as a flurry a Guard or Counter meets once (`bladesOf`); a weapon
    may be a focus too (`boosts`). The weapon art is kenjutsu at the weapon's **mastery**
    (`rules/mastery.ts`, `CombatGear.mastery`: a weapon never held lets half the art through), so a
    master of shuriken can be ordinary with a sword; throws are the weapon art aimed by
    perception. Yours is `character.weaponMastery` (`game/weaponMastery.ts`: the academy's kunai
    and tantō at graduation, then each drill that `practises` a hand and each fight carried into
    closes part of the gap; read in words, never numbers; a save without it is at home with all);
    an authored fighter's is `PersonArsenal.weaponMastery`. Gear has
    ranks D–A: shops sell D and C, B to chūnin; A and `unique` named weapons are never sold. A home-cooked recipe sets
    `character.meal`; its `buff` is another `ModifierSpec` in `characterModifiers` and
    `spendTime` clears it when the day ends. **Cooking is a skill** (`systems/cooking`,
    `GameState.cooking`): recipes are learned (three `starter`s, cookbooks at a grocer, people's
    `recipes` lessons, a job's `reward.recipeId`), each has a `rank` (a cook manages one above
    their grade) and a mastery from times cooked, and every dish has one role
    (`docs/design/cooking-plan.md`): its buff may also make hard work cheaper (`energyCost`,
    read through `hardWorkEnergy`), sleep heal more (`sleepHealing`), injuries mend sooner
    (`injuryNights`), time with people count for more (`bondGain`, `warmed`) or your own job
    checks sharper (`checks`, `yourCheckValue`); `health`/`chakra` come back as you eat.
    Dishes are cooked by hand at the stove (`game/stove.ts`: three beats against the recipe's
    `method`, giving a `mealQuality` that scales the dish through `buffAt`/`amountAt`) or as
    usual; `experiment` puts pantry ingredients together to discover recipes. Ingredients
    are bought or gathered: `wilds` places (woods, river, shore, marsh, mountain water, desert) are
    foraged (`forage`) and fished (`fish`, by spot) once a day each, drawing from `finds` by
    season, hour and cooking grade (`shared/wilds.ts`, `shared/waters.ts`, `shared/desert.ts`,
    fish in `shared/fish.ts`).
    A fish has a **family** (white, oily, freshwater, shellfish), and a recipe slot may take any
    fish of one (`FamilyCount`): the cook's chosen fish first, then the cheapest, and the dish is
    named for it (`game/pantry.ts`; read a recipe's ingredients only through it).
    A dish cooked well brings its `provision` into the day's fights (`CombatantSetup.provisions`,
    rules in `rules/provisions.ts`: fortified, steady, antidote, second wind); never a stat.
    A `snack` (tea, sweets) sits beside the meal for the next stretch of the day (`snacks.ts`).
    A pack's own dishes live in `packs/<id>/recipes.ts`, taught by its people and books;
    travelling merchants (`Stall.visits`, `game/merchants.ts`) bring other regions' food.
    Hunger works the same way: the player sees a Hunger meter (100 − satiety), and each
    stage (`hungerLevel`: peckish, hungry, starving) is a `ModifierSpec` plus a fight-strength
    multiplier in `game/hunger.ts`; starving also blocks hard work (`weakFromHunger`).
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
20. **Ranks are earned in scenes.** The chūnin exam (`ExamDef`, `systems/exams`) is held on its
    calendar dates (twice a year; rumours and the sensei's word the week before) and entered at
    the mission hall with the sensei's nomination (bond, their judgement of your grades, a
    record of jobs) and a team of three (`game/exam/entry.ts`; a replacement only if the
    sensei's `toleratesReplacement`). The run (`exams.run`) is a scene with a `busyReason`; its
    stages are a discriminated union (`mind`, `survival`, `tournament`): the forest is an
    `examOnly` team mission of encounters whose ends come back to the exam, the tournament is
    bouts against rivals generated from the seed. Every stage records conduct marks
    (`conduct.ts`), and the verdict weighs conduct with results. A promotion is its own scene
    (`exams.ceremony`): the rank, the vest, and unlocks derived from data (`exam/unlocks.ts`).
    The exam is the main road to chūnin, not the only one (`exam/routes.ts`; each ceremony keeps
    its `route`, which picks what is said): a genin who is ready (`readinessGap`) is raised in the
    field for a clean B-rank or deadly job, at the end of an arc with `recommends` (its patron's
    words), or on their sensei's word at a lesson after a year (high regard, no exam days away,
    never a sensei who holds students back).
    **Where a promotion is held** (`exam/promotionDay.ts`): the exam's, a field promotion and an
    arc's where you stand; the village's own (a jōnin's nomination, a sensei's recommendation) on a
    day set at home (`PROMOTION_NOTICE_DAYS` ahead, `exams.promotionDay`), and no job that would
    keep you away over it is signed out (`dateClash` in `awayNotes.ts`). If the day comes while you
    are away anyway, it is held without you and the rank waits at the home village's mission hall
    (`collectPromotion`).
    Jōnin are nominated (`promotionsEarned`, a happening that needs you `free`) once the record earns it, in a ceremony
    that reads the record back; S-rank hunts for jōnin-grade rogues are theirs. Those not
    sitting it are **spectators** (`exam/spectators.ts`, the exam's `spectators` lines): in the
    week before, your sensei invites you to watch when they won't put you forward (a teammate
    tells you instead when your sensei's grip is loose), and on the day anyone at home may spend
    an afternoon watching the finals (`watchFinals`): two finalists from the seed, above the
    last round's rival, in a watched fight (`exams.spectating` routes its end to
    `resolveFinals`: a card, a little perception and intellect, nothing else).
21. **Crews are assigned per job.** Who goes with you is decided for each posting
    (`systems/missions/crew.ts` for the rules, `game/crew.ts` for the people, both hashing the
    seed and the day it went up): alone, your old team (the sensei leads it from C-rank, and
    out of the village), genin you lead, a chūnin squad, or under a jōnin. The rules read the
    job's rank, its **danger** (its worst foe's `EnemyDef.danger`: petty, armed, deadly, elite),
    whether it is **away** (a road, an `endsAt`, or posted only in another town; `jobProfile`)
    and your rank and record: a genin goes alone only on in-village chores against petty foes
    and never on B or A, and in the genin years (`underSensei`, `game/mentorship.ts`) every job
    out of the village is led by the sensei (`docs/design/sensei-plan.md`); a chūnin takes
    only safe B-rank work and A-rank only under a jōnin; a jōnin's A-rank work goes to them alone
    as their senior record grows. The board, the start action and `validateCrews` all enforce
    them. The run keeps its `crew`; allies, orders, the medic, check roles and bond all read it
    (`game/missionTeam.ts`), never your genin team directly.
22. **Jobs can keep you away for days.** A `leg` stage is days on the road (`game/road.ts`):
    each day passes to the next morning through the same `spendTime` as home (hunger,
    healing, peers and the board catch up), with an evening meal from your pack (ingredients
    with `road`, sold at the grocer) and a night in camp (`CAMP_HEALTH_SHARE` of a bed's
    healing). Your sensei, leading your team out, gives the week's lesson by the fire
    (`lessonAway`). A job's days away (`daysAway`) show on its notice, it must pay at least
    `MIN_RYO_PER_DAY_AWAY` a day (validated), and your sensei won't sign you out for one that
    would make you miss an exam they'd nominate you for (`game/awayNotes.ts`).
23. **Missions remember.** A run keeps **marks** (flags), **threads** (counters shown as a word
    and dots, `ThreadDef`) and a **ledger** (what changed the outcome, and why, for the debrief)
    (`systems/missions/story.ts`, `outcomes.ts`). Any stage can carry a `when` `Condition`
    (marks, threads, who is along, world marks and village **tallies**: counts kept across jobs
    such as `mercy`, moved by a `tally` effect and read as they stood when the job began); one that doesn't hold is passed over (`game/story/state.ts`
    `settle`), so a story branches by stages appearing, not by a graph. Results carry
    `Outcome`s (effects plus a ledger line): failing forward (`onFailure: 'forward'`) sets marks
    rather than docking pay. Story stages are `decision` (options with a `Tone`: the crew's bond
    and the charge's trust move by their tastes, and whoever felt it most says so; an option
    whose `when` fails may still show, closed, with its `unseen` reason), `camp`
    (pick a few activities before the fire burns down) and `ending` (the first that fits). A
    `leg` with a `region` may bring a road event (`content.roadEvents`, drawn by hash,
    `story/roadEvents.ts`): likelier the more danger its road holds (`ROAD_EVENT_CHANCE`, the leg's
    `danger`, else the job's worst foe), from the events that danger and the season allow, weighted
    by `rarity`, passing over those met lately (`atlas.recentRoad`) and `once` ones met for good.
    An event is a `kind` (`systems/missions/roadEvents.ts`): a written `decision`, or one the game
    gives its choices (`story/roadChoices.ts`, the one that meets the road first, the one that keeps
    clear of it second): an `encounter` of bestiary
    foes no worse than the road (`partiesFor`; trips only, a job's fights being its own), faced as
    the run's `detour` stage or gone round; a `find` taken into the pantry; `weather` waited out
    for part of the day or pushed through; a `sight` that teaches a little (`story/roadAfter.ts`); or
    a `traveller`, one of the pack's people of the road (`TravellerDef`, `content.travellers`, each
    its own road event), met meeting by meeting (`story/travellers.ts`, `atlas.travellers`): a
    meeting that `needs` what an earlier one left them remembering is passed over without it, and
    one may end with a gift (a recipe, a find, word of the nearest place you haven't heard of). A job
    may have a `charge` (whose trust is a thread) and `twists` (a hidden mark rolled at the
    start). What the crew say comes from `content.voices` by moment and trait. The **debrief**
    (`game/debrief.ts`) reads it all back: the ledger line by line with the pay each moved (a
    `noted` outcome, a clue found, gets a stamp),
    each crew member's bond since the start and last word, a grade (clean, rough, botched), and
    on a failure what would have helped (the best approach to the check, or the foe's trick).
    A ledger line's tone is only how it reads; a **setback** is declared where it happens
    (`LedgerLine.setback`: a failed check, docked pay; never a hurt taken on purpose) and the
    grade counts those. A line is something you did, told with a "you", unless it declares its
    own subject (`ledgerSubject: 'its-own'`, validated in `validateLedger.ts`); the debrief never
    guesses grammar from the words.
24. **Jobs leave something behind.** Outcomes can make the village remember (`world` effect →
    `village.marks`) and give everyone along a shared memory (`memory` → `village.memories`).
    What lasts (world marks, tallies, memories) is held on the run and kept only when the job
    is done (`releaseHeld`), so a failed job leaves nothing behind. A job with `needsWorldMark`
    is posted only once the village remembers it (a follow-up), one with `closedBy` no longer
    once it remembers that, and a `once` job never after it is done (a job that counts a tally
    must be `once` or an arc's, validated);
    a rumour with `worldMark` goes round only then, ahead of other talk. Memories show on the
    person's sheet and come up by the fire. Clients count the jobs you've done for them
    (`village.clients`, `game/clients.ts`); one you've worked for asks for you by name and
    pays `CLIENT_RETURN_SHARE` more (not on standing jobs). `validateStory` checks every world
    mark waited for is one some job leaves behind.
25. **Long stories are arcs of jobs.** An `ArcDef` (`content.arcs`, `systems/missions/arcs.ts`)
    is acts of jobs following Harmon's circle; an act's jobs are open together once the act
    before is passed, never posted at random (`Availability` kind `arc`). An act's `pass` says
    how: every job (`all`, the default), `any` one (leads: the rest stay open until a later
    act's job is done) or `one` (a fork: taking one closes the others). Jobs read
    earlier acts through world marks (`remembers`, a snapshot taken when a job starts). The
    board pins each arc under way (`views/arcs.ts`: its rule as a stamp, the act's jobs, which
    open their notices, and leads still open), and a job's notice says what finishing it will
    close (`arcNote`: a fork's other roads, leads not followed). An act may be based in another town
    (`ArcAct.baseLocationId`): its jobs are posted at the office there, and while it is open,
    going there is orders, not leave. A job may leave you somewhere else (`MissionDef.endsAt`,
    walked there by its legs): the "go" act's job takes you to the base, the last brings you home.
    A job may walk the **map's road** instead of legs of its own (`game/jobRoads.ts`): a `road`
    stage (`to: 'outbound'` to where it `goesTo`, or `'home'` to your village) is the quickest open
    way, worked out when the job is taken and kept on the run (`MissionRun.ways`), walked as its
    legs with a camp between stretches and the routes' regions and danger; read a job's stages
    through `activeMission` (or `jobAsWalked` on the board), never `def.stages` alone. A stage
    straight after a road with `at: n` happens after its nth stretch; a town's inn or a landmark
    on the way is a stop; and while a job is on its road it plays on the journey map
    (`sceneOnScreen`, `jobRoadNow`). Validated in `validateJobRoads.ts` (a real `goesTo`, a way
    from every hall, `endsAt` where the last road leaves you, pay for the days, `at` only after
    a road).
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

27. **The genin years are sensei-led** (`docs/design/sensei-plan.md`). While you are a genin with
    a sensei (`underSensei`, `game/mentorship.ts`) they run your week. How each sensei does it is
    data: `SenseiWays` on the `SenseiProfile` (`content/senseis.ts`: philosophy, lens, grip,
    cadence, formats, feedback, rituals, rewards, mission posture, opening test, gatekeeping,
    class regard; validated for coherence in `validateSenseis`), and every dimension is read by a
    rule, never only by text. The week (`game/sensei/plan.ts`) is drawn from the seed and the
    week, never the Rng: their cadence of meetings, the first the full lesson, the rest short
    sessions in their formats (`senseiSession`: energy, no time slot, a share of a lesson split
    over the week). Your sensei's **regard** (`GameState.mentor`, `game/sensei/state.ts`) is
    their judgement of you, apart from the bond: kept meetings raise it, missed ones lower it by
    their grip as each day is settled (`settleMentor`, a happening as time passes; excused on a job, away or
    laid up), and the nomination reads it. Their gatekeeping sets the pass and permit bond stages,
    how many jobs a nomination wants and their **readiness** standard (`game/exam/readiness.ts`,
    read for every road to chūnin): `rounded` (a skill at C and breadth across the rest) or
    `specialist` (every need of the kind of fighter you fit best at C: `exam/fighterTypes.ts`,
    a close fighter, a weapons fighter, a marksman, a ninjutsu fighter, an illusionist, a sealer, a medic, a sensor,
    hybrids, all-rounders and tacticians (two arts), a Gentle Fist striker, a binder and a swarmer,
    and those read by what they bring (`exam/kitReadiness.ts`, on the stat scale: a beast partner's
    companion, a hive user's hive, a summoner's summons; work is never set for those),
    each need met any of several ways, getting in close by speed and eyes or by ninjutsu; the
    canon cast against them, and what they miss, is in `docs/design/research/fighter-types-cast.md`); readiness reads skills and those needs, never a sharp mind or a fast body alone,
    and a specialist steers the assignment to what your kind lacks once your art is at C. Their
    mission posture sets their stance in a job's
    fights. After each lesson they coach you (`game/sensei/coaching.ts`): judge last week's
    **assignment** (a stat to raise a step, set by their lens; open, it is a `ModifierSpec` on
    the character, off your best art) with a reward of their kind or lost regard, may name a
    talent you haven't found, and read you aloud (`read.ts`: your thinnest defence, what beat
    you, your edge). The **first meeting** (`opening.ts`, a scene after the chakra paper) is
    their test from the pack's `senseiTests` (never failed: your approaches against their
    philosophy set regard) and one question: shown everything, or not. The **curriculum** (the
    pack's `curriculum`, ordered by philosophy in `curriculum.ts`) is the tutorial: each beat is
    told once, just before the thing it explains (the first drill, spar, job, meal, journey…;
    `curriculumBefore`/`curriculumAfter`, happenings that need you at home and off duty), in the sensei's own words for their
    feedback manner; what is left is offered on their slip, one a day; nothing is locked behind
    it. What a sensei says at sessions, sign-offs and morning notes is the pack's
    `senseiSpeech`, picked with `tellFresh` so it doesn't repeat. Turning up raises regard only to
    `ATTENDANCE_CEILING`; past it, only what you do counts. On a job they lead, an evening
    with them is a camp choice of its own (`story/fireside.ts`): a little of who they are, and
    what they saw of you. Once a
    week they keep a **team day** (one of their rituals) and pick a job off the board for the
    team. Their **story** (`ways.story`) is four personal conversations by bond stage; a reply's
    `worldMark` may open their arc. The chūnin ceremony carries their **farewell**
    (`farewell.ts`: a parting gift, a memory), and the rank ends the years. Read a sensei's ways
    only through `waysOf` (`generate.ts`): a pack may leave `ways` out, and they are generated
    from an archetype (`content/senseiArchetypes.ts`), coherent by construction.

28. **Senseis can be composed from hand-written parts** (`docs/design/sensei-generation-plan.md`).
    A pack's `senseiParts` (`content/senseiParts.ts`) are **temperaments** (how they talk and
    teach: an archetype for their ways, a style, a lesson, a bio, traits, a haunt and a voice
    kit), **pasts** (a wound, four story conversations with slots, a foe and the text of a
    two-job arc, plus which temperaments, arts, nature and regions fit them and how they bend
    the ways) and the pack's **grounds** (where a past is settled) and grown-up **names**. When
    the context is built, `withSenseiPool` (`game/sensei/pool/`) composes one sensei for every
    past and every temperament that can carry it, from the pack and the sensei's id alone
    (`pool-<past>-<temperament>`, so adding parts never renames anyone): a `PersonDef` with
    `sensei.pooled`, `voice` and concrete `ways` (bent by the past only as far as
    `senseiWaysProblems` allows), their four conversations, their foe, their arc's jobs (posted at
    the home hall) and the arc. They are ordinary content, so every system reads them and
    validation checks them (`senseiPool.test.ts` validates the expanded packs). A save meets only
    the few its seed draws (`game/people/pooled.ts`: `POOL_IN_VILLAGE`, different pasts,
    temperaments, arts and names; `everyone` leaves the rest out) and its own sensei; team
    assignment offers the best fit and the best fit in another art from the other side of the
    roster (one authored, one generated). A sensei's `voice` speaks in coaching, by the fire and
    at the farewell; authored senseis may have one too.

29. **Sound is synthesised, decided by the game, played by the UI.** No audio files: every
    sound and loop is built on the Web Audio graph (`ui/audio/voices.ts`: koto, flute, taiko,
    bell, clappers…), so it works offline and costs nothing to ship. The game names the moment
    (`game/sound/`: `soundAfter` for an action, `reportSound`, `beatSound` for a fight's beats,
    `musicMood` from the scene, clock and calendar); `ui/audio/effects.ts` says what each
    `Sound` is made of and `loops.ts` how each `MusicMood` goes (bars of scale degrees, read by
    `score.ts`, varied by hash after the first time round, never `Math.random`). A
    fight's sounds grow with the turn behind them: the plan engine tags each turn's lines with
    its **force** (the told line's `force`, `plan/staging.ts`: the maker's grade in the art, an area's
    size, the element), `beatSound` passes it on, and `ui/audio/force.ts` layers an echo, a
    boom and a roll by grade, a swell by area and a colour by element over the plain recipe. Volumes
    (`AudioSettings`) belong to the device, not the save: a second `SaveStore` (`prefs`) holds
    them. Audio starts on the first tap, as browsers require; every enabled button taps.
    The **title screen keeps the player's own hour** (`views/titleLight.ts`: the device clock read
    in `ui/screens/menu/useTitleLight.ts`, held with `?hour=19:30` to see any sky): dawn, morning,
    day, dusk, evening and night skies (`ui/art/TitleSky.tsx`), lanterns lit one by one from dusk
    and all burning by night, and an `Ambience` under the music (`ui/audio/ambience.ts`: a dawn
    chorus, birdsong, crickets, the night wind), on the music's volume. Its **weather** is made up,
    never looked up (`views/titleWeather.ts`: drawn from the calendar day by the season's odds, the
    same for everyone that day; snow only in winter, and the seasons turned over for a clock
    south of the equator, read from the device's time zone: `views/hemisphere.ts`): cloud, mist, rain or snow drawn over the sky
    (`ui/art/TitleWeather.tsx`), rain or a snow hush in place of the hour's sounds, held with
    `?weather=rain`.

30. **Days end with a sheet** (`docs/design/day-end-plan.md`). The day's record
    (`GameState.daybook`, `game/daybook/`) is closed by `noteDayEnd` (a happening after each
    action), so a day ends the same way whether you slept (`sleep`, `takeRoom`) or pushed on
    through the night. What has a **fact** is read from the day's facts (`GameState.facts`,
    `game/facts/`: written by the one function that makes the change, `recordFact`; a wound
    taken by `inflict`, each injury with its own `instance`, a job done by `afterStage`), never
    from a dawn-against-night comparison; which facts the sheet tells is `onTheSheet`, an
    exhaustive switch. What grows by degrees (stats, bonds, finds, the purse) is still a snapshot
    taken at dawn (`openDay`) and compared at the next (`closeDay`). A new day lets the facts of
    the days before go, once your sensei has settled them. Days on a job, a journey or an exam aren't kept (the debrief tells them). The sheet
    (`views/dayEnd.ts`) shows only the sections something happened in, each kind of change with
    its own look (moments sealed, growth as a grade bar, people with what getting closer opens
    next, finds as tiles, the purse as ledger lines read from the record's ryo chips), and the
    day ahead as plaques (`views/dayHooks.ts`). `settings.dayEnd` picks the full sheet, a morning
    slip or nothing.

31. **You have a rival** (`docs/design/rival-plan.md`, `game/rival/`). Once your team is settled,
    `chooseRival` takes a classmate on another team by a **shape** rolled from the seed (prodigy,
    neck, chaser, fallen: the gap is never evened out) and a temperament from their traits.
    Nothing of the rivalry happens while you are apart (the `rival-day` happening needs you `with`
    them: another town, a job, a journey or an exam keeps you apart): no challenge or needling is
    made, a standing challenge lapses at no cost (its `otherwise`), and a contest needs them around. The `rival` slice keeps their **heat** (Bitter to Sworn; replies move it by tone and their
    tastes, and your team and sensei lean by theirs: `replies.ts`), the **tally** (spars, races;
    first to each grade, scored by `rivalScored`, a happening), at most one **challenge** (theirs
    on the day's turn, on the ground that suits them, lapsing after the next; or yours from
    their sheet, once a day, for pride or a purse) and one **beat** (a moment waiting for your
    reply, a provocation among them: a scene with a `busyReason`). A **race** (`race.ts`) is
    three legs of steady, push or the roofs, each answering another, with their move read by
    perception. The **cruel** tone needs knowing them; barbed replies leave them `rattled` for
    the next race. A rival behind you trains harder (`drive.ts`), the one open exception to
    peers growing by the same rules. Their ink is `--rival`, never a gain or cost colour.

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

34. **The editor lays changes over a pack** (`docs/design/editor-plan.md`, `game/edits/`). An
    edit is a sparse override (`ContentEdits`: fighters by roster id, only the stats and the
    technique list that differ), never a copy, so what is left alone follows the pack. Edits
    are kept on the device (a third `SaveStore`, read defensively by `readEditBook`) and laid
    over the pack by `withEdits` when a context is built (`contextForPack(packId, edits)`).
    Versus uses them at once; a new game copies its pack's edits into `GameState.edits` and is
    rebuilt from that copy on load, so a game keeps the world it began with. Each change is
    kept only while it differs from the pack (`editStat`, `editTechniques`), and a fighter or
    the whole pack goes back as written by dropping its entry (`resetFighter`, `NO_EDITS`). The
    editor only keeps out what would break a fight: it refuses an empty technique list and
    doesn't offer another clan's techniques or a summons without a contract.
    **Techniques made in it** (`game/edits/made/`) are new content beside the overrides
    (`ContentEdits.techniques`, ids `made-…`): a draft whose verbs' fields are declared once
    (`VERB_FIELDS`) for the form, the checker and the reader of untrusted data alike; never a
    written chakra cost (a fight charges what it does); asked how it reaches where its verbs
    don't settle it, from the ways its art may write (`made/delivery.ts`; keeping needs one, while
    one made before the forge asked still loads, fights by its art's guess and is flagged to be
    set); read in the forge as a fight will read
    it (`forgeView`), and given to fighters on the Fighters page, where any technique's card
    opens its page read in that fighter's hands (`editorTechniquePage`). One marked taught
    (`ContentEdits.taught`, `made/shelving.ts`) goes on the home village's shelf for its rank
    (academy E–D, library C–A, never S), so a new game can learn it.
    Its technique finder (`browseTechniques`, `game/finder/`) filters by art, rank, element and
    **kind** (`techniqueKinds`: blade arts, nin-taijutsu, projectiles, power-ups and gates,
    clones…, read from what a technique does, never tagged, so a new one needs no code), each
    facet counting what the others leave, a page at a time. The Jutsu deck uses the same finder
    (`ui/components/finder/`) once it holds enough cards to need it, its art still the coloured
    chips.

### Content packs

- A pack is `src/content/packs/<id>/index.ts` exporting a `ContentPack`; register it in
  `src/content/packs/index.ts`. Validation runs on it automatically.
- Fan packs (names we don't own) go in the conditional branch of the registry, so
  `VITE_EXCLUDE_FAN_PACKS=true` tree-shakes them out. CI's `check:release` fails if fan names
  leak into a release build; add a marker for each new fan pack to `scripts/check-release.mjs`.
  Build a fan pack's object inside a `/*#__PURE__*/` IIFE and mark content helpers called at
  module level `/*#__NO_SIDE_EFFECTS__*/`; otherwise array spreads and calls keep its data alive.
  Name a fan pack's jobs in its arcs by literal id, not `JOB.id`: a property read survives
  tree-shaking and keeps the job's text in the release build.
- Generated additions to people's kits and to the shelves (`content/kitAdditions.ts`) are laid
  over a pack's people and locations rather than written into them: the fan pack's canon kits
  and fill (`packs/naruto/canonKits/`), the original pack's lantern techniques and fill
  (`packs/original/kits/`, `techniques/lantern/`). How they were made is in `prototypes/`.
- Content is typed TypeScript for now (type-checked, validated, zero runtime cost). If packs
  ever need to be authored outside the codebase or loaded at runtime (mods, downloads), move
  them to JSON with a runtime schema at the same `ContentPack` boundary — nothing else changes.

### Recipes

- **Add or rewrite a combat engine (fight style):** implement `CombatEngine` in
  `systems/combat/engines/<name>/` on top of `rules/`, export its factory from
  `systems/combat/index.ts`, and add it to `defaultEngines()` in `game/context.ts`. It appears
  in the fight-style picker automatically (shown once more than one style is offered). No
  other code changes. Shelving an engine moves it to `shelvedEngines()` (if saves may be
  mid-fight in it) and migrates saves that chose it. The view tells the fight as events
  (`CombatView.story`, `storyContract.ts`); an engine that tells in lines reads them into events
  with the narration module. Narrate damage and healing
  with `harmLine`/`healLine` (`rules/narration.ts`) so the amount shows as a chip, never in the story.
  Name fighters only through `tell` (`rules/telling.ts`): a template's slots (`{a}`, `{a.poss}`,
  `{a.s}`, `{t.their}`…) are filled from each fighter's `called` and `grammar`
  (`CombatantSetup`), so the player is "you", a spirit "it" and everyone's verbs agree, and the
  line carries whom it named for the watch screen; a fighter named again in one sentence is
  named by their pronoun where it is plain whose (and a subject pronoun by name again where
  someone named before would take the same one), and a template never writes "you" into its
  words, never opens on a pronoun with no one named before it, and names a fighter once a
  sentence (`plan/templates.test.ts` reads every template in the engine). Plan & Watch picks words
  fresh (`plan/fresh.ts`: by hash, passing over templates used in the last few lines, "again"
  lines when a fighter repeats themself), weighs hits by the share of health they took
  (`plan/hitVoice.ts`), tells a technique by how it reaches (its delivery, never its art:
  `plan/castVoice.ts`), tells falls and the fight's close (`plan/falls.ts`) and sums the fight up
  for its card (`CombatOutcome.summary`, `plan/summary.ts`: a fold of the story's events,
  `plan/chronicle.ts`, carried past its trimming: a lost fight lasts until you went down, and its
  turning point is the biggest swing before the deciding fall, never the killing blow). **A
  template declares what its words claim** (`plan/claims.ts`: who moved or held their ground, a hit came clean, a
  pool running low and whose, why it went as it did, that it points back at the line before,
  that someone stands, that it tells a fall): the chooser passes over a template the
  moment's facts don't bear out (a guarded hit is never "clean", a breath move never "scrapes
  together chakra", a slip is told by the cause worked out first), and the told event carries its
  claims (`ToldEvent.claims`), so the **honesty check** (`src/test/bench/honesty.ts`, run with the
  story check after every act the benches and golden fights play) holds each against the events
  around it, nothing told of a fighter already down but their fall, the close and the blow that
  did it. A bank whose every line claims something is told only where its caller knows it holds;
  a line told with no template that fit is marked `unfit` and fails the check
  (`plan/banks.test.ts` tells every bank as its callers do). A new claim is a field there, a fact
  the chooser fills, and a check. Rules and
  instructions go in the view's `prompt`, never the log.
  Plan & Watch tells its story through one writer (`say`, `plan/toldPools.ts`: what moved since
  the last line is recorded before the line, each line read into its `told` event), and a
  fighter's health through one (`plan/health.ts`: `setHealth` records who did it and why; a hit
  goes through `wound`, which does everything a hit does: a clone pops, a hold breaks, threads
  slip, a coward runs, the fallen go down). `patch` can't set health and a lint rule keeps it out
  of object literals elsewhere in the engine; another keeps the narration module's markers (`⟦`)
  out of every other file. A line written with `reactionLine` says whose defence met whose attack
  (`{ by, on }`) and `causeLine` whom its cause is about (the subject: whose attack, step or hold),
  its kind read once from `CAUSE_KIND`; a slip's cause comes from the avoid roll's own parts
  (`plan/causes.ts`: the part that did most to make it likely). Staging (`plan/staging.ts`) sets
  each turn's lines as its maker's (`actor`), where the fight stood and how big the turn was, and
  the statuses it changed; each exchange opens with where everyone stands, and as it ends and as
  an act hands back the story is brought level with the fight (`plan/storyLevel.ts`). The watch
  screen's beats are a fold of the events (`game/views/fightReplay.ts`) between the plan screen's
  rounds; the first exchange's divider opens a round (`opensRound`), and the plan screen says why
  the last round went as it did from that round's events (`game/views/roundWhy.ts`: turns off
  your plan, your attacks, who hurt you, your defences, what it cost, causes by kind for whom they
  are about); a slip with no Dodge ready is stamped `missed`. The benches check after every act
  that the story folds to the fight and that no health moves untold (`src/test/bench/storyCheck.ts`).
  A fight that ends
  is kept as `combatFinale` (its last view) so the stage plays the final exchange before the
  result card; like a report, it never blocks play, and `leaveFight` closes it. Removing an engine or
  changing its id needs a migration for saves that are mid-fight in it or have it chosen.
- **Add a player action:** add a variant to `GameAction` (`game/actions/types.ts`), write a
  handler (`check` + `perform`), register it in `game/actions/registry.ts` (the compiler
  insists), expose it through a view model, add tests.
- **Add something the world does to you:** a happening, never a call added to `dispatch` or
  `spendTime`: write its rule as a function of the state (it doesn't ask where you are), add an
  entry to `AFTER_ACTION`, `BEFORE_ACTION` or `TIME_PASSING` (`game/happenings/`) at the point
  in the order it belongs, with its `needs` (does it reach you? then where must you be?) and its
  `otherwise` (held, lapsed or told differently when they fail), and update the order test.
- **Add a system:** create `systems/<name>/` with `<name>.ts`, `index.ts` (public API) and
  `<name>.test.ts`. Add its slice to `GameState` + `createNewGame` + a save migration.
- **Add content:** add entries to the pack's arrays _and_ offer them at a place (training at a
  training place, food at a stall, missions at a mission hall). Run `npm test` — validation
  catches broken references and anything no place offers.
- **Add a content pack:** copy `packs/original/`, change ids/names, register it. Keep every
  pack complete; packs don't inherit from each other.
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
- **Say how a technique works:** its **tags** (`systems/techniques/tags.ts`,
  `docs/design/technique-tags.md`: delivery, shape, needs of the target, lands as, catches,
  answered by, execution) are read from what it has by `tagsOf` (`systems/combat/rules/tags/`).
  **Delivery is declared, never read from words** (`docs/design/delivery-tags-plan.md`): only
  structure settles it (`settledDelivery`: summons or clones only, body; a field; a spin, burst;
  self verbs, self; a kenjutsu technique, weapon), so every other technique writes
  `tags: { delivery: [...] }`, chosen by the definitions in `tags.ts` from how it reaches, and
  validation fails one that doesn't say (`readingOf(t).sure`) or writes a way its art may not
  (`offersDelivery`, `systems/techniques/deliveryArts.ts`, the forge's choices too: never a weapon,
  a field or the user alone, which only structure gives; an illusion only through the eyes, the
  ears or the senses, or as bodies; eye contact only for an illusion; grapple and charge only
  taijutsu and ninjutsu). A
  technique no one validates (a riposte built in the engine, an old made one) falls back to its
  art's guess, unsure. Write the other axes only where the reading is wrong, each axis given
  replacing it. Ask `tagsOf`, never read `tags` directly. Only a sure `thrown` on a body art makes
  thrown steel (`isThrownSteel`, `rules/throws.ts`). The engine reads them: a target that doesn't fit
  a move's needs is never aimed at and is told why (`rules/tags/fits.ts`, `plan/fitting.ts`), a
  point strike does less to a big body and a whole-body move more (`catchScale`), a `recovery`
  rests a technique (`plan/recovery.ts`), `follows` asks the target held by its user, and holds
  are told in the words of how they reach (`plan/lingering.ts`, `plan/takingHold.ts`). A summon
  that is `pooled` (Pain's Paths) spends its caller's chakra (`plan/pooled.ts`). Where a written
  delivery's words seem to say otherwise is listed by `prototypes/technique-tags/` (a hint for a
  person to look at, never read by the game); `validateTags.ts` checks every technique.
- **Add a technique:** give it a `rank` (E–S, the letters of ability grades): anyone may learn
  it, and rank sets the time: above the learner's grade in its discipline it is studied at half
  pace for each rank of the gap (`studyPace`) and arrives unstable until their grade catches up;
  only real prerequisites lock it (`learnBlocker`). Physical needs (nature, reserves, control grade) go in `needs`. Starters must be rank E.
  Write how it reaches (`tags.delivery`) unless its verbs or a blade art settle it (validated;
  "Say how a technique works" above). Its shape in a fight: `reach` (bands, when not its art's usual reach, or for a blade art the
  weapon's; ask `reachIn` with the fighter),
  `accuracy` (sure, steady, wild: a multiplier on slipping it, and wild hits harder; `slipChance`
  in `rules/defence.ts`), `needsTarget: 'open'` for a finisher that waits for a dazed or held
  foe (`plan/finishers.ts`) and a damage effect's `hits` (a flurry: the power split over 2–5 blows,
  each dodged alone; a Guard or Counter meets only the first). An `area` effect has a `size` (small,
  wide, vast; `rules/verbs/area.ts`): a wide one is hard to slip, beats a plain Guard (only a
  swap or a wall escapes it) and throws the fight apart to mid; a vast one can't be outrun,
  throws it to far and leaves dust that blinds both sides (`plan/blast.ts`). Keep vast rare. The academy's technique sheet
  (`views/techniqueSheet.ts`) reads all of it, so what the player is told is what the fight does.
- **Add a clan, talent or trait:** add it to the pack's `clans` (or the shared `talents`/
  `traits`) with stat bonuses and a `ModifierSpec`. A talent (special note) has a `weight`
  (major, minor or flaw) and, if it contradicts another, a mutual `opposite`. **Add a habit:** a
  `QuirkDef` in `shared/quirks.ts` with the traits it `warms` and `cools` (validated real, never
  both). Clan-only techniques set `clan` on the
  `TechniqueDef` and are listed at the academy; only members see and learn them. Every pack
  needs a `none` clan (validated).
- **Add a person:** add a `PersonDef` to the pack's `people` (appearance via `look()`, whose
  last argument pins the face parts that make them themselves; every part left out is read from
  their id by `faceFromKey`, so nobody shares a face, and facial hair is never handed out; a
  schedule of place ids in the start location, or in their `homeLocationId` if they live elsewhere, a `rank` and `stats` via `statLine()`, and
  optionally an `aptitude` via `talent()`, and an `arsenal`: the techniques and perks they fight
  with in place of the academy kit, each a pack technique with its own source; validated). List
  their whole canon kit: they fight with, and teach, a technique only once their current
  grades carry it (`canPerform`, `game/people/capable.ts`), so a genin grows into theirs. Any stat may be any grade at any rank: write
  skills from the rank chart as an average, the body from real athletes and the mind as the person
  (`docs/design/stat-model-plan.md`). Senseis need `role: 'sensei'`, a
  `sensei` profile (style, lesson text) and a `teacher` profile (quirk, steering, `teaches`
  technique ids, price) with its `ways` (how they run a team, `content/senseis.ts`, and their
  story: four personal conversations at stages one to four, validated, the last leaving the
  world mark that opens their arc, tested for every sensei who takes a team); at least two
  specialties must exist among senseis taking a team (validated). A sensei who already leads a
  team of their own sets `offered: false`: never offered, kept by a save that chose them.
  Anyone else who should teach on their own terms gets a `teacher` profile too. A favour price
  needs a conversation reply with that `favour` id (validated).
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
- **Make something editable:** add its override to `ContentEdits` (`game/edits/state.ts`), read
  it back defensively in `editsFrom` (`book.ts`), lay it over the pack in `withEdits`
  (`apply.ts`), keep it only while it differs from the pack (`edit.ts`), give it a view in
  `view.ts` and a page in `ui/screens/editor/`. A shape a save can't read needs a migration,
  since saves keep their copy.
- **Add a sensei temperament or past:** a `SenseiTemperament` in
  `content/shared/sensei/temperaments.ts` (an existing archetype, traits, a haunt, a full
  voice kit) or a `SenseiPast` in `content/shared/sensei/pasts/` (the temperaments that can carry
  it, at least three; regions some ground of every pack has; a foe and its encounter; four beats;
  the arc's text), using only the slots `{name}`, `{art}`, `{lost}`, `{foe}`, `{keepsake}`,
  `{place}`, `{you}` and `{them}`, and the pronoun forms of the people among them (validated): names
  and pronouns are drawn, so never write he, she or they for one person; write `{name.they}`,
  `{lost.their}`, `{foe.them}` (or `{them.their}` in a beat) and agree verbs with `{name.s}`,
  `{name.es}`, `{name.is}`, `{name.was}`, `{name.has}`, `{name.does}`, `{name.'s}`. The pool
  grows by itself; `senseiPool.test.ts` checks every new sensei is valid content.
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
- **Add an enemy:** add an `EnemyDef` (stats, techniques, a `danger` that fits its strength,
  optional `nature`, `traits`, and `healthScale` for a creature bigger or smaller than a person) to the
  pack's `enemies` (a foe with a name of their own is `proper`, with `pronouns`; a common one is
  "the bandit thug" in the story, from its `noun` when lower case won't do: `game/foeNames.ts`) and use it in a mission's combat stage. A new trait goes in
  `COMBAT_TRAITS`, its rule in `rules/kit.ts` or `rules/conditions.ts`, its counter text in
  `game/scouting.ts`, and every engine must honour it.
- **Add a technique verb:** a technique's `effects` is a list of verbs applied in order
  (`systems/techniques/effects.ts`). A new verb goes in `VERBS` with its scaling profile
  (which user stats drive it, which target stats resist it) in `rules/verbs/profiles.ts`;
  Plan & Watch applies it in `engines/plan/jutsu.ts`. An empower may open a step of a
  **ladder** (`opens`, `systems/techniques/ladders.ts`: the Eight Gates), climbing at most
  `LADDER_REACH` steps past the one open and holding until the body gives out; a technique may
  need a step open (`needsOpen`). Each step's lift, the chakra surge, its band and when it is
  worth opening live in `rules/verbs/ladders.ts`, judged on what the fight has shown
  (`plan/climbing.ts`: taijutsu first, a band at a time, from the kit: openings take no plan
  slot, and only a step the body could hold a couple of exchanges); its price is its **toll**
  (`rules/verbs/tolls.ts`: breath, then health, each exchange; spent stamina, speed and strength
  once it shuts, and past the seventh a collapse), never the technique's own health price
  (validated); validation checks every needed step can be climbed to
  by the pack and by each arsenal that holds it. Shelved engines read a technique
  through `primaryEffect`. Verbs that leave something behind (knock, pin, drain, afflict:
  burn, bleed, poison; counter, a readied riposte) keep their rules in
  `rules/verbs/lingering.ts` and their play in `engines/plan/lingering.ts`, which wears them
  down at the end of each exchange.
- **Add a clan compound:** a `compound` place (`clanId`, optional `headId`) in the clan's
  village, listed in that village's `quarter`, an `outsiders` stance on the `ClanDef`, and
  schedules that bring its people home for a slot or two (and out for others, so they can be
  met). A clan of another village names it (`ClanDef.village`, a location id): its compound
  stands there, and it is never offered at creation or drawn into your year (`homeClans`,
  `game/homeClans.ts`; read the start village's clans only through it). Validated in
  `validateCompounds.ts`.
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
- **Add a chakra beast:** an animal changed by chakra (`docs/design/chakra-beasts-plan.md`)
  goes in `content/shared/bestiary/chakraBeasts.ts` with `chakraBeast: true`, chakra, techniques
  of its own (`beastArts.ts`, `beastArtsWater.ts`: no person learns them, so they need no other
  source and nobody else may hold them; `validateChakraBeasts.ts`) and any gift as `perks`
  (mimicry, foresight) or a hive or dust shield. The bestiary bench fights it like any foe.
- **Give a foe a companion:** add the companion as its own `EnemyDef` (stats, a `danger` no
  worse than its master's, its traits and `healthScale`) and list it in the master's `retinue`
  with a `tell` (`open` at heel, `kept` out of sight, `hidden` inside the body). Validation
  checks the link; the fight, scouting and the notice pick it up.
- **Add a fight tool:** add a `ToolDef` to `shared/tools.ts` (or a pack's own list) with an
  existing `effect` and list it in a gear place's `toolIds`. A new effect goes in
  `COMBAT_ITEM_EFFECTS` with its rule in `rules/items.ts`; every engine must offer it.
- **Add a mission:** add a `MissionDef` and list it at a mission hall. It is posted from time
  to time once the player's record reaches `minMissionsCompleted`; set `standing: true` for
  jobs that are always available (every pack needs one a fresh genin can take — validated).
  `reward.scrollId` / `reward.gearId` hand over a technique scroll or a named weapon once.
- **Add a journey (a medium job):** fill the escort template (`jobs/templates/dRankEscort.ts`,
  the reference: `docs/design/missions-plan.md`), or write one like it: a charge, a few legs
  with a `region`, a check that fails forward, a camp, a twist with a decision, an encounter
  and an `ending`, then the road home. A template's `threads`, `charge` and `twists` are filled
  like its stages.
- **Add a long story:** write its jobs (any tier), list them at a mission hall, and add an
  `ArcDef` to the pack's `arcs` with its acts (beats, a line, the jobs, and a `baseLocationId`
  for an act lived in another town, with `endsAt` on the jobs that take you there and back, and
  a `road` stage with `goesTo` rather than legs of their own). Leave world marks in
  outcomes for later acts to `remember` (validated: every remembered mark is left by some job).
- **Add many jobs of one shape:** write a `MissionTemplate` (`content/missionTemplates.ts`) with
  `{slot}` placeholders and their meanings in `placeholders`, then add `MissionFill`s giving every
  slot a value (`packs/original/jobs/`); a fill's `ground` sets where its fights happen, where the
  template leaves them on open ground. Fills become ordinary missions on the board; validation
  reports any slot left unfilled, and tests check each fill gives exactly what its template asks.
- **Add a technique:** give it a source (validated): the academy (rank E–D), a library (its open
  shelves keep standard techniques to C, for genin once their sensei signs the permit at a
  lesson, `game/permits.ts`; B is the restricted stacks, chūnin only; A is the sealed archive,
  jōnin only), a teacher's `teaches` (clan techniques only from clan members), or a mission's
  scroll reward. A person's `arsenal` is not a source.
- **Decide who goes on a mission:** nothing to set. A job's rank and its foes' danger decide
  the crews it may get (decision 21); a crew joins every fight as allies and each member gains
  bond on success. Give a check approach a `role` (tracker, sensor, medic) when the best crew
  member should take it (validated: only on jobs someone takes with a crew).
- **Add an exam stage kind:** add a variant to `ExamStageDef` and `StageProgress`
  (`systems/exams/exams.ts`), its play in `game/exam/`, its choices in `views/exam.ts` and its
  checks in `validateExams.ts` (the compiler lists the switches). Exam text (the paper's
  questions, the forest mission, the bouts' lines) lives in the pack's `exam.ts`; ceremony words
  in `SettingText.promotions`.
- **Write a mission's story:** declare its `threads`, an optional `charge` and `twists`; gate
  stages, approaches and options with `when`; give results `Outcome`s with a `ledger` line; end
  on an `ending` stage whose last ending has no `when`. `validateStory` checks every mark read
  is set somewhere, every thread named is kept, tones are real and every region has road
  events. **Add a road event or a voice line:** `content/shared/road/` (everyday, season and
  rough-road files, `wildEvents.ts` for foes, finds, weather and sights, and `travellers.ts` for
  people of the road, validated in `validateTravellers.ts`; an event may ask a
  least road `danger`, `seasons`, a `rarity`, `once`, or world marks it waits on or is closed by
  (`needsWorldMark`, `closedBy`, as a job's); every region a road crosses keeps a
  non-encounter one for any road and season, and a foes event a band its least road may bring,
  validated; effects may name only
  `daylight` and `charge` threads) or `content/shared/talk/voices.ts` (every trait
  needs a line for every moment).
- **Add foes to a mission:** use an `encounter` stage (recon, then an approach, then maybe a
  fight) with a shared template (`content/shared/encounters.ts`: which approaches and recon make
  sense, base alertness, flavour a stage may swap) and a `job` kind; how each way past pays per
  job lives once in `systems/missions/encounterPay.ts`. Give a fight stage a `ground` when it isn't open
  ground (forest, town, room, lake). Keep a plain `combat` stage only where a
  straight fight is the point (a duel, a surprise attack). On team jobs a check falls to the best
  teammate for it (`bestHandFor`, `game/missionRoles.ts`).
- **Add a school technique:** a fighting style (Lantern Wind, River Draw…) is techniques with
  the same `school`, taught by that school's teachers (`teaches`), never shelved. Standard
  techniques (no `school`, no `clan`) go on the academy rack (E–D) and the library (C open
  shelves, B restricted, A sealed), so every art has plain moves at every grade before any style.
- **Add a combination technique:** two `TechniqueDef`s whose `combo.partnerTechniqueId` name
  each other (validated); offer them at the academy. A teammate knows the half in their
  specialty, and a half plays only beside someone on your side who knows the other.
- **Add gear:** add a `GearDef` (`kind` weapon/armour/focus with its shape, level or boosts,
  `rank`, cost) to the pack's `gear` and list it at a `gear` place (a smith, an outfitter);
  `unique` pieces are never listed. **Add an ingredient or recipe:** ingredients go in
  `shared/kitchen.ts` (sold at a market stall's `ingredientIds`) or `shared/wilds.ts` (found
  in a `wilds` place's `finds` or a fishing spot's `catches`; a fish needs a `length` and, unless
  only its own dishes take it, a `family`); recipes go in
  `shared/recipes.ts` (or a pack's own list) with a `rank`, one role (don't make a bigger copy
  of another dish's buff) and a way to learn it: a cookbook (`CookbookDef`, sold at a stall's
  `cookbookIds`), a person's `recipes`, or a job's `reward.recipeId` (validated). **Add a meal
  effect:** a field on `ModifierSpec` combined in `combine`, worded in `describeSpec`, read at
  one hook in `game/`.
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
- **Add a build or upbringing:** add a `BuildDef` (`shared/builds.ts`: starting bonuses, a
  `ModifierSpec` whose `limitBonus` moves strength and speed limits, and `comfortStrength`) or an
  `UpbringingDef` (`shared/upbringings.ts`: `family` clan or clanless, `earlyTraining` points,
  an optional `focus` they must go into, and a spec). Every pack needs the defaults old saves are
  given (`DEFAULT_BUILD_ID`, `DEFAULT_UPBRINGING`; validated).
- **Add a kind of student (quick pick):** add an `Archetype` to `systems/profile/archetypes.ts`:
  where its training goes (slots: a stat, `specialty`, `clan-arts`), its gifts in order, an
  optional flaw and bloom. Tests check every quick pick spends the file and never more.
- **Add a conversation:** add a `ConversationDef` (generic, or with `personId`) with a
  `minStage` and choices that each carry a `Tone`. Traits' `likes`/`dislikes` decide how a
  tone lands, so new tones need tastes on the traits that care.
- **Add talk for everyone:** a `ConversationDef` with `about` (specialty, trait, clan or role)
  is a template: anyone with a topic of that kind may say it, and its `{slots}` are filled from
  the topic. The slots each kind offers are `TOPIC_SLOTS` (`content/conversationTopics.ts`);
  topics give exactly those words (validated). Shared templates and topics live in
  `content/shared/talk/`; clan topics in each pack. A friend's newest stage is talked about first.
- **Add a discipline:** add it to `STAT_IDS` and `DISCIPLINES`, a colour token, a card glyph,
  starter technique in every pack's `disciplineStarters`, drills, and a save migration that
  gives existing characters the base value.
- **Add something to the end-of-day sheet:** a change the dawn snapshot can see goes in
  `DayStart`/`DayEnd` (`game/daybook/state.ts`, with a save migration) and its row in
  `views/dayEndRows.ts`; a reason to come back tomorrow is a hook in `views/dayHooks.ts`, read
  from the rule that makes it true.
- **Add a sound or a music mood:** add the id to `SOUNDS` or `MUSIC_MOODS` (`game/sound/`), have
  the game pick it, and give it a recipe in `ui/audio/effects.ts` or a loop in `loops.ts` (both
  `Record`s keyed by id, so a missing one is a type error). Keep effects short and in the music's
  keys; check levels stay under the limiter.
- **Add a backdrop or icon:** add the id to `BackdropId`/`IconId` in `content/art.ts` and the
  drawing to `ui/art/` (a `Record` keyed by id, so a missing drawing is a type error). A
  backdrop is a scene in `ui/art/scenery/` (400×240, bottom-anchored), built from the kit there
  (ridges, lanterns, townhouses, pines) and painted with the `bd-*` classes, whose inks
  `tokens.css` sets per time slot; glows are gradients, never blur filters. An icon
  (`ui/art/icons/`) is two-tone: its outline is `currentColor`, so it takes the ink of where it
  sits, over fills from the icon palette; discipline signs fill with a tint of that ink. A
  portrait (`ui/art/Portrait.tsx`) is drawn from a `Look` two ways: where there is room, a bust
  in ink on paper (`portrait/InkBust.tsx`: a head turned three-quarters, every line a brush line
  from `brush.ts` that swells and thins, flat shadow, hair in layers); narrower than `INK_FROM`,
  or framed as a face, a lantern shadow (`Shadow.tsx`: their profile cut from black paper), which
  holds up small where a face doesn't. Both are put together from the appearance's `FaceParts`
  (shape, figure, eyes, brows, nose, ears, expression, age, facial hair, a mark) and hair style:
  a new part is a union member in `systems/profile/face.ts` and a drawing in the matching
  `Record` (hair in `Hair.tsx` and the shadow's `HAIR`). A look also carries a **bearing**, read
  from the person and never stored (`personLook`, `playerLook` in `game/people/looks.ts`): what
  they wear for their rank (`Dress`: a jacket, a senior's flak vest, a villager's robe), their
  art, and the character on their wooden name tag (`PersonDef.seal`, a kanji of their name, else
  the first kana read from how it is spelled: `people/seal.ts`). Point lists are written flat
  (`points([x, y, …])`) so a drawing's data stays on a few lines. No blur filters.
- **Run in a native shell (the desktop or phone app):** implement a `StorageBackend`
  (`platform/storageBackend.ts`: read, write and remove the `save`, `prefs`, `edits` and `rescue`
  slots, writes atomic) and add a `NativeBackend` that detects the shell to `NATIVE_BACKENDS` in
  `platform/chooseStores.ts`. `openCachedStores` reads everything at boot and writes behind each
  save, so the game stays synchronous; a failed write is reported by the next save, and the
  service worker is registered only outside a shell. In the desktop app a window close is held
  until the writes under way are done (`platform/keepWrites.ts`, at most `HOLD_LIMIT_MS`), and a
  quit asked during it goes ahead once the window closes (`electron/main.ts`). The phone app's is
  `platform/capacitorBackend.ts` (files in the app's data directory) with `phoneShell.ts`
  (status bar, Android back as Esc); `docs/mobile.md` says how to build it.
  The **App builds** workflow (`.github/workflows/app-builds.yml`) builds the Windows installer
  and the Android APK on every push to main and keeps them as run artifacts, never a public
  release (the repository is public); Android is release-signed from the repository's secrets
  when they are set (`docs/app-builds.md`). `build:release` is a node script
  (`scripts/build-release.mjs`), so every release command runs from any shell.
- **Change the save shape:** bump `SAVE_VERSION`, add a migration in `game/persistence/migrations.ts`,
  and a test that a previous-version save still loads. Never break existing saves.
- **A save is never lost quietly** (`ui/saveKeeping.ts`): loading never throws (`readSave`; a
  migration that chokes is an error, not a crash), and the `rescue` store keeps one copy of the
  last save that couldn't be read, was written by an older version (as it was before migrating)
  or was replaced by a new game or a loaded save. Settings, Save data copies the save out as
  text, loads one pasted in and brings the kept copy back (from the title only). A screen that
  throws while drawing shows the crash screen (`components/CrashScreen.tsx`), never a blank
  window; anything that replaces the save must go through `replace` in `useGameSession`.

## Code quality rules

### Structure

- One concept per file. **Files ≤ 300 lines (enforced)**; split before you hit it.
- Every module folder exposes a deliberate public API through `index.ts`; everything else is private.
- Functions do one thing: **complexity ≤ 15, nesting depth ≤ 3, ≤ 4 parameters (enforced)**.
  Group related parameters into a named object type rather than adding a fifth.
- Prefer pure functions `(input) => output`. Side effects live only in `ui/` and `platform/`.
- Put logic in the lowest layer that owns it: formulas in systems, orchestration in `game`,
  presentation in `ui`. If the UI is computing game rules, move it into a view model.

### Structural rules (design these in from the start)

- **One source of truth, one writer.** Every value the player sees comes from one place and is
  changed by one function. Never rebuild state backwards from text, logs or end results.
- **Order is a contract.** Anything replayed or shown step by step (a fight, a day, a journey) is
  an ordered list of events, each carrying the changes it causes; the screen folds them in order
  and never reads ahead. A new mechanic that changes a value emits its change at the moment it
  happens. (The fight screen broke this and drifted for months: `docs/design/event-stream-plan.md`.)
- **What reaches you declares where you must be.** Anything that happens to the player without
  their choosing is a happening with `needs` and an `otherwise` (`game/happenings/`), never a
  location test written inside it. (Rival challenges reached the player in another town because
  this was missing: `docs/design/happenings-plan.md`.)
- **Behaviour comes from declared data, not names or words.** If code checks an id, a name or a
  description's wording to decide behaviour, the data is missing a field or a tag: add it (as the
  technique tags did, `systems/techniques/tags.ts`).
- **Fighters decide by playing it out, never by a rule for a situation.** A thinking fighter's
  choice comes from the planner trying moves in the engine and keeping what scores best
  (`mind/planner/`). When fighters choose badly, fix what the search sees, for every fighter at
  once: which moves it tries (the shortlist, ordered by one general estimate), how it scores where
  a fight stands (`value.ts`), how far it looks. Never write a list of moves for a goal, a kind of
  foe or a moment ("facing a killer, try a hold, Evade, a step back"), and never copy an instinct
  rule into the planner. Objectives only weight the score. The instinct rules (`survival.ts`,
  `crowding.ts`, `resting.ts`, `setups.ts`…) are the fallback for fighters who don't think and
  for the test runner: they shrink as the search covers them, and gain a branch only where a new
  mechanic needs one for a fighter who doesn't think to use it at all. (Objectives proposing
  their own moves slipped past this: `docs/design/research/objectives-choose.md`.)
- **State the invariant, then test it.** For every pipeline, write down what must always hold
  (shown equals told; a cost is paid once; the fold of events equals the end state) and test it
  across everything the benches already play.
- **The second time a kind of bug appears, stop patching.** Find the structural cause, write it
  up and fix that, rather than adding another hint or special case.

### TypeScript

- `strict`, `noUncheckedIndexedAccess`, `exactOptionalPropertyTypes` are on. Don't weaken them.
- **No `any` (enforced).** Use `unknown` and narrow. Casts (`as`) only at true trust boundaries
  (deserialising a save, decoding an engine's opaque state), with a comment.
- **No `enum` (enforced)** — use string-literal unions (`as const` arrays when you need a list).
- **Named exports only (enforced).** `import type` for types **(enforced)**.
- Mark data `readonly`. Model alternatives as discriminated unions and `switch` exhaustively
  **(enforced)**.
- Expected failures return `Result<T>` (`core/result.ts`); `throw` only for programmer errors
  (e.g. an unknown id that validation should have caught).

### Naming & readability

- Names say what things are in game terms: `missionsCompleted`, not `mc`; `slotsUntilNextMorning`, not `calc()`.
- Tunable numbers are named constants at the top of the file (`HOSPITAL_FEE`), not magic numbers.
- Comments explain **why** or a non-obvious rule, not what the next line does. Every public
  module gets a short header comment describing its responsibility.
- Player-facing text lives in content or in the handler that produces it — keep it in one place.

### Testing

- Every system has a colocated `*.test.ts` covering its rules and edge cases.
- Game-layer behaviour is tested by dispatching actions (`src/test/gameFixtures.ts`).
- Use seeded `createRng(n)` for anything random; tests must be deterministic.
- A bug fix comes with a test that would have caught it.
- The UI has smoke tests (`ui/App.test.tsx`) for the core loop; keep them passing and add one
  for each new screen.
- **Golden transcripts** (`src/test/prose/goldens/`) are the game's text as the player reads it
  for fixed seeds (the first hours in each pack, a run of jobs, talk). A change to any player-facing
  text changes them: run `npx vitest run src/test/prose -u` and read the diff before committing.
  The **prose lint** (`src/test/prose/lint.test.ts`) holds the style measures and slips of
  `docs/design/prose-plan.md` to `budget.ts`: they may only get better, and a pass that improves
  them lowers the budget.

### UI design rules (the "Village Hub" design)

- **Navigation has three layers.** The dock (里 Here · 旅 Travel · 術 Jutsu · 縁 Bonds · 忍 Shinobi · 記 Record)
  is always present except in scenes. _Here_ is the current location's village screen, whose
  place cards open place pages. Scenes (missions, fights) take over the whole screen and
  return to where you were.
- **Desktop leads; the phone is a second arrangement, not a second game.** New screens are
  designed for a wide window first, then arranged for the phone, and both offer the same
  actions. On a wide window (`useWideScreen`,
  `ui/layout/`, the one place the breakpoint lives) `.app.wide` lays out a side rail (the dock
  and the village's places, number keys for tabs), the main column and the you panel (vitals,
  the time, what waits on you, on every tab). It arranges the same screens and offers the
  same actions as the phone; its styles live in `styles/wide.css` (place pages, whose lists
  spread into grids, in `wide-places.css`; the other tabs in `wide-tabs.css`), every rule under
  `.app.wide` or `.wide-main`, so the phone layout never changes with it. To set parts of a
  screen side by side, wrap them in a `Pane` (`ui/layout/Pane.tsx`): `display: contents` on a
  phone, a column on desktop. Sheets (a person, your companion, a notice, the stove, the fight
  guide) open as a drawer from the right over a `SheetBackdrop`, and Esc or a tap outside closes
  them. Keys on desktop go through `useKeys` (`ui/layout/`, which leaves fields, modifiers and a
  focused control alone), and keys reach only what is on top: every sheet and card laid over the
  page (a `SheetBackdrop`, a report, the day's sheet, versus's fighter picker) is a `KeyLayer`
  (`layout/KeyLayer.tsx`), a stack in which only the top-most open layer is live, so every key
  under it, its Esc included, is suspended wherever it is drawn; a new sheet takes one and
  nothing else. Which game card is laid over play is the game's to say (`overlayOnScreen`: a
  report, or the day's sheet, waiting on a fight's or trip's last moments). A story scene keeps
  its frame at every width (`SceneBox`), so crossing the breakpoint never remounts it. Number
  keys take a scene's choices (`useChoiceKeys`, with a `KeyHint`) and Enter the primary one, and
  a fight's watch screen plays on Space, steps on the arrows and skips on S. What the watch
  screen stages follows the log, never a press (`useWatching`: lines are staged once they exist,
  so a step still out on its worker can't skip its round, and while it is out the stage and the
  card table offer nothing to press), and a beat flashes and sounds from its own data
  (`healthMoves`, the first beat against everyone as the beats began) and only going on, never
  stepping back. Pointing at
  something on desktop previews it in the panel beside it (`useHoverPreview`: a Jutsu card in the
  detail panel, a fighter's read on the plan screen, and in its place a card's technique as the Jutsu tab
  reads it: `fightTechnique` through `CombatOption.techniqueId`, shown by `JutsuDetail`); a click still picks. Scenes still take the
  whole screen; the ones in `WIDE_SCENES` (`layout/sceneLayout.ts`: the mission, the journey and the
  fight's plan and watch screens) set their panes side by side (`wide-scenes.css`), and what only the
  desktop shows beside a scene is a view model too (`missionSoFar`). Every other scene is a story
  scene: one wider reading column, its `.choices` bar numbered by CSS and pressed by
  `ChoiceBarKeys`, so a new scene with a choice bar gets both without code, and beside it the
  panel of what the scene is about (`sceneBeside`, a view model: the job, the person you face,
  or you; drawn by `SceneSide`). A new scene kind takes a case in `sceneBeside`.
  The title menu sits outside the app frame and has its own arrangement (`WideMenu`, styled in
  `wide-menu.css` under `.main-menu.wide`): a game's title screen, a list of choices (arrows move
  the mark, Enter or a number takes it) beside a panel telling the one marked, with your save
  card (`saveSummary`: your portrait, rank, place and day) under Continue.
  Versus setup on a desk (`VersusDesk`) fills the window: the bout, the roster and a profile,
  each scrolling on its own; the profile follows the pointer through the roster and is never
  empty, and Enter fights.
  The academy file on a desk (`CreationScreen`, `FileRail`, `wide-creation.css`) sets a lacquer
  rail beside the page: the student as they stand (face, standing, fighting grade, report card,
  techniques chosen) and the file's pages, any turned already open to go back to; the page lays
  its options out in a grid, and Enter turns it, Esc goes back. Techniques are slips on paper
  there (`TechniqueCard slip`), never the deck's tall cards.
  The editor on a desk fills the window too: the roster, then the fighter's stats and their
  techniques side by side (stacked below 1300px), the cards short as on a profile.
  The Record on a desk keeps its header in view, lists the journal's days beside the feed (the
  day being read marked, a click going to it; below 1300px the feed has the column) and sets the
  field book's entries two across.
  Bonds on a roomy desk (`useRoomyDesk`, 1300px and up, beside `useWideScreen`) sets everyone in
  a list you can search by name beside the page of whoever is picked (`PersonPage`, the drawer's
  page), which follows the pointer; narrower desks keep the cards and the drawer.
- **Each page is designed for its job**, not built from one generic list: training is a drill
  board, the market is stalls with price tags, home is your room with tappable objects, the
  mission hall is a notice board, the academy is a scroll rack. New place kinds get their own
  presentation.
- **Every village looks different**: backdrop + sky by time slot (`.sky[data-slot][data-land]`).
- **Feedback lands near the thumb**: the ticker above the dock, the choice bar in scenes, and
  report cards for milestones (fight result, mission debrief, defeat).
- **Story text never contains numbers.** Numbers go in chips: green gain, amber cost, red harm.
- **Discipline colours are fixed**: taijutsu ember, ninjutsu blue, genjutsu violet, kenjutsu
  steel, fūinjutsu ink-gold, spirit teal.
  Techniques are always shown as the same card (`TechniqueCard`), in the deck and in fights.
- **Disabled things say why**, and when possible what fixes it ("Needs 30 energy. Nap or eat first.").
- **Locked content folds away** (sealed notices, "Coming up" scrolls, coming-soon destinations)
  with what unlocks it.
- **Materials, not app chrome.** The look is a lantern-lit village at night: paper (notices,
  records, slips), lacquer and wood (panels, the dock), ink (stamps, seals). Surfaces carry the
  washi grain (`--grain`, `--grain-ink`); corners are near-square (`--radius`). Status marks are
  ink stamps (`.badge`, `.place-badge`), never filled pills. Colour marks meaning (a discipline,
  a gain, a cost), never decoration: no gradient fills on cards or tiles.
- **Avoid the generic-template look.** No small uppercase letter-spaced labels (labels are
  sentence case; a section label is a serif heading), no " · "-joined meta lines (write a
  phrase), no coloured left-edge bars on cards, no emoji. Check new screens by screenshot on a
  wide window and at 390px, not just by tests.
- **Tokens only**: colours, fonts and radii come from `ui/theme/tokens.css`. Icons and scenery
  are inline SVG in `ui/art/` (offline, no image files). Tap targets ≥ 40px. Motion is subtle
  and always disabled under `prefers-reduced-motion`. Night is the default theme.

### Formatting & hygiene

- Prettier decides formatting **(enforced)**. ESLint must pass with zero warnings **(enforced)**.
- No dead code, commented-out code, or orphan files **(enforced for orphans)**.
- Keep dependencies few. Justify any new runtime dependency.

## Definition of done

1. `npm run check` (and `npm run check:release`) are green.
2. New behaviour has tests; boundaries respected without lint/arch exceptions.
3. Save compatibility preserved (migration + test if the shape changed).
4. Works on a wide window and at phone width (≈390px), and offline.
