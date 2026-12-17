---
paths:
  - "src/game/board*.ts"
  - "src/game/crew*.ts"
  - "src/game/road.ts"
  - "src/game/missionTeam.ts"
  - "src/game/missionRoles.ts"
  - "src/game/clients.ts"
  - "src/game/jobRoads.ts"
  - "src/game/awayNotes.ts"
  - "src/systems/missions/**"
  - "src/content/missionTemplates.ts"
  - "src/content/jobProfile.ts"
  - "src/content/validateCrews.ts"
  - "src/content/validateJobRoads.ts"
  - "src/content/packs/*/jobs/**"
  - "src/content/packs/*/arcs/**"
  - "src/content/packs/*/*Missions.ts"
  - "src/content/packs/*/missions.ts"
  - "src/content/shared/jobs/**"
  - "src/game/views/arcs.ts"
  - "src/game/views/boards.ts"
---

# Jobs, crews and arcs

## Decisions (their numbers are kept)

17. **The jobs board rotates.** Most jobs are postings that stay up a few days; `standing`
    jobs (patrols) are always there, once a day; jobs above your record are never shown, not
    even sealed. Postings come from `hashUnit(seed, day, id)` (`game/board.ts`), so the board
    is reproducible and catches up lazily without consuming the game's Rng. Tests that take a
    specific job use `postEverything` (the default `newGame` fixture does).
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

## Recipes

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
- **Decide who goes on a mission:** nothing to set. A job's rank and its foes' danger decide
  the crews it may get (decision 21); a crew joins every fight as allies and each member gains
  bond on success. Give a check approach a `role` (tracker, sensor, medic) when the best crew
  member should take it (validated: only on jobs someone takes with a crew).
