---
paths:
  - "src/game/people/**"
  - "src/game/rival/**"
  - "src/game/compounds.ts"
  - "src/game/homeClans.ts"
  - "src/game/views/personSheet.ts"
  - "src/game/views/bondPath.ts"
  - "src/game/views/personFacts.ts"
  - "src/game/views/rival*.ts"
  - "src/game/views/people*.ts"
  - "src/systems/bonds/**"
  - "src/content/people.ts"
  - "src/content/conversationTopics.ts"
  - "src/content/shared/talk/**"
  - "src/content/shared/conversations.ts"
  - "src/content/packs/*/people.ts"
  - "src/content/packs/*/conversations.ts"
  - "src/content/packs/*/compounds.ts"
  - "src/content/packs/*/talk/**"
---

# People, bonds and your rival

## Decisions (their numbers are kept)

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
15. **People have real stats and a rank; peers grow on their own.** (The old rule, companions
    derived from your mission record, is retired.) Every `PersonDef` has a `rank` and `stats`
    (authored with `statLine`; on the scale, any grade at any rank) and may have an `aptitude`;
    generated genin get theirs at generation from the save's seed. Genin train every day
    (`game/people/regimen.ts`) through the same growth formula as you, caught up lazily per day
    like the board (`peopleGrown` in `game/people/progress.ts`, hashing the seed, never the
    Rng) into `people.progress` (stats plus `lastGrownDay`). Two of a day's four drills go to their
    **goal**, the stat their readiness shortfall names (`game/people/goal.ts`,
    `docs/design/genin-growth-plan.md`), so a genin works at what they are judged on (a teammate's profile says what, and the
    exam notice links to it), and a session with you in it counts `GOAL_SESSION_BONUS` for them; your
    teammates also get your sensei's weekly lesson, in that goal (the sensei's specialty once
    they are ready), a spar trains your partner too, and each crew member who fought beside
    you learns from the fight by your rule (`fightGrowth.ts`, `teachPerson`). Fights and scouting read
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

## Recipes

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
- **Add a clan compound:** a `compound` place (`clanId`, optional `headId`) in the clan's
  village, listed in that village's `quarter`, an `outsiders` stance on the `ClanDef`, and
  schedules that bring its people home for a slot or two (and out for others, so they can be
  met). A clan of another village names it (`ClanDef.village`, a location id): its compound
  stands there, and it is never offered at creation or drawn into your year (`homeClans`,
  `game/homeClans.ts`; read the start village's clans only through it). Validated in
  `validateCompounds.ts`.
- **Add a conversation:** add a `ConversationDef` (generic, or with `personId`) with a
  `minStage` and choices that each carry a `Tone`. Traits' `likes`/`dislikes` decide how a
  tone lands, so new tones need tastes on the traits that care.
- **Add talk for everyone:** a `ConversationDef` with `about` (specialty, trait, clan or role)
  is a template: anyone with a topic of that kind may say it, and its `{slots}` are filled from
  the topic. The slots each kind offers are `TOPIC_SLOTS` (`content/conversationTopics.ts`);
  topics give exactly those words (validated). Shared templates and topics live in
  `content/shared/talk/`; clan topics in each pack. A friend's newest stage is talked about first.
