---
paths:
  - "src/game/profile.ts"
  - "src/game/aptitude.ts"
  - "src/game/growth.ts"
  - "src/game/breakthroughs.ts"
  - "src/game/nature.ts"
  - "src/game/student.ts"
  - "src/game/creation*.ts"
  - "src/game/scouting*.ts"
  - "src/game/hunger.ts"
  - "src/systems/profile/**"
  - "src/systems/stats/**"
  - "src/systems/modifiers/**"
  - "src/game/views/classHonours.ts"
  - "src/game/views/fileReadBack*.ts"
  - "src/game/views/creation*.ts"
  - "src/content/shared/builds.ts"
  - "src/content/shared/upbringings.ts"
  - "src/content/shared/talents.ts"
  - "src/content/shared/traits.ts"
  - "src/content/shared/quirks.ts"
  - "src/test/pacing/**"
---

# Identity, creation and growth

## Decisions (their numbers are kept)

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

**Decision 16, continued: what a number means** (from the combat decision; it holds for every stat).

Every number has a frame of reference (`docs/design/stat-model-plan.md`): values run 0–60, and
`statTier` grades one E–S (S from 40), read by kind (`STAT_READING`, `statTierOf`): a skill (the
arts and chakra control) against the ordinary shinobi of each rank (E genin, D good genin, C chūnin,
B jōnin, A good jōnin, S elite: an average, never a cap), the body against real athletes (world
class at A; beyond human, S, comes from techniques that boost it), the mind as individual. And
`fightingPower` rates a whole stat line; `game/scouting.ts` reads an opponent against you (threat,
fighting style, and with sharp eyes their standout stats) for fights, sparring partners and mission
notices, from the same stats the fight uses.

## Recipes

- **Add a clan, talent or trait:** add it to the pack's `clans` (or the shared `talents`/
  `traits`) with stat bonuses and a `ModifierSpec`. A talent (special note) has a `weight`
  (major, minor or flaw) and, if it contradicts another, a mutual `opposite`. **Add a habit:** a
  `QuirkDef` in `shared/quirks.ts` with the traits it `warms` and `cools` (validated real, never
  both). Clan-only techniques set `clan` on the
  `TechniqueDef` and are listed at the academy; only members see and learn them. Every pack
  needs a `none` clan (validated).
- **Add a build or upbringing:** add a `BuildDef` (`shared/builds.ts`: starting bonuses, a
  `ModifierSpec` whose `limitBonus` moves strength and speed limits, and `comfortStrength`) or an
  `UpbringingDef` (`shared/upbringings.ts`: `family` clan or clanless, `earlyTraining` points,
  an optional `focus` they must go into, and a spec). Every pack needs the defaults old saves are
  given (`DEFAULT_BUILD_ID`, `DEFAULT_UPBRINGING`; validated).
- **Add a kind of student (quick pick):** add an `Archetype` to `systems/profile/archetypes.ts`:
  where its training goes (slots: a stat, `specialty`, `clan-arts`), its gifts in order, an
  optional flaw and bloom. Tests check every quick pick spends the file and never more.
- **Add a discipline:** add it to `STAT_IDS` and `DISCIPLINES`, a colour token, a card glyph,
  starter technique in every pack's `disciplineStarters`, drills, and a save migration that
  gives existing characters the base value.
