---
paths:
  - "src/game/sensei/**"
  - "src/game/mentorship.ts"
  - "src/content/senseis.ts"
  - "src/content/senseiParts.ts"
  - "src/content/senseiArchetypes.ts"
  - "src/content/senseiSpeech.ts"
  - "src/content/senseiTests.ts"
  - "src/content/curriculum.ts"
  - "src/content/shared/sensei/**"
  - "src/content/packs/*/sensei*.ts"
  - "src/game/views/sensei*.ts"
---

# Senseis and the genin years

## Decisions (their numbers are kept)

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
    `specialist` (every need of the kind of fighter you fit best at C, among the kinds your limits
    let you become: `exam/fighterTypes.ts`,
    a close fighter, a weapons fighter, a marksman, a ninjutsu fighter, an illusionist, a sealer, a medic, a sensor,
    hybrids, all-rounders and tacticians (two arts), a Gentle Fist striker, a binder and a swarmer,
    and those read by what they bring (`exam/kitReadiness.ts`, on the stat scale: a beast partner's
    companion, a hive user's hive, a summoner's summons; work is never set for those),
    each need met any of several ways, getting in close by speed and eyes or by ninjutsu; the
    canon cast against them, and what they miss, is in `docs/design/research/fighter-types-cast.md`); readiness reads skills and those needs, never a sharp mind or a fast body alone,
    and a specialist steers the assignment to what your kind lacks, the art itself included (`readinessShortfall`, the same answer your teammates' goal drills read). Their
    mission posture sets their stance in a job's
    fights. After each lesson they coach you (`game/sensei/coaching.ts`): judge last week's
    **assignment** (a stat to raise a step: while you fall short of their standard, the stat
    your readiness shortfall names, a rounded sensei's lens choosing among the skills that close
    the gap (`sensei/lens.ts`); once you are ready, their lens over everything; open, it is a `ModifierSpec` on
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

## Recipes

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
