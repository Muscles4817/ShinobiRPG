# How genin train and grow

**Status:** planned 18 December 2026 from six decisions agreed with MJ. All four steps built, and decision 6. Where a step had to differ from the plan, the text below says so ("Built:").

Your teammates, your rival and every other genin grow on their own (decision 15,
`.claude/rules/people.md`): daily drills in their specialty, its support stat and a body stat,
plus your sensei's weekly lesson for your teammates and whatever you train with them. Nothing in
that growth reads how a genin is judged (`exam/readiness.ts`). A sealer is judged on chakra
control, and nothing a sealer does trains it. So whole teams can never sit the chūnin exam
(`docs/design/research/nomination-timing.md`: no team entered any exam in 24 runs of 300 days).
This plan decides how genin should grow: a teammate works towards something, and the exam
comes at about the second sitting.

## The decisions

1. **Every genin works towards a goal.** The goal is the stat that would do most for what they
   are furthest from, the art itself included. One of their four daily drills goes to it.
2. **Their sensei sets the goal.** A specialist steers to the next unmet need of the genin's
   kind; a rounded sensei steers by their lens, as they set your assignment.
3. **Jobs and fights grow them.** A crew member who fought beside you learns from the fight by
   the rule that teaches you.
4. **They keep pace with you.** The target: a keen player and an average teammate both ready by
   the second exam (day 119), a gifted teammate sooner, a weak one by the third (day 175).
5. **You can help.** Their profile says what they are working on and how far off it is, and a
   session with them in that stat helps most.
6. **Someone who won't make it:** left until the steps below are played. If a teammate is still
   far off at the second exam, the sensei might then offer a swap even if they normally wouldn't.
   Built (agreed with MJ after step 4, in two parts): first, a fighter is judged as a kind they
   can become; then the swap, for those still slow.

## The design

### One shortfall, read by everything

`exam/readiness.ts` works out one structured **shortfall** for a trainee under a standard:
the need, the way chosen to meet it, the stat to work, and the words. It replaces both
`readinessGap` and `readinessFocus`, which today decide separately (and `readinessFocus` with a
gate on the art, which is what leaves the player in the report's showboat case unsteered). The
exam blocker, the drill, your assignment, the profile line and the exam notice all read the same
shortfall, so what is shown always matches what is told.

- **The trainee** is one shape for you and for a genin: stats (with what they bring, as
  `personReadinessLine` reads it), aptitude and limits. A genin's limits come from `growthOf`,
  which `caughtUp` already works out.
- **Specialist:** the first unmet need of their kind (`fighterTypeOf`, `unmetNeeds`), art
  included, met by the nearest way **within their limits**. A way whose stat can't reach C for
  this genin is passed over for another way of the same need. If no way can, that is a case for
  decision 6, not a goal that never moves. Built: a stat counts as reaching C only if its limit
  clears C by `LIMIT_EASE`, the stretch over which growth eases towards a limit; a limit just
  above C left a genin crawling for months. With no reachable way, the nearest is still worked.
- **Rounded:** the lens picks among the stats that would close the rounded gap, not among all
  stats. That way a weakest-stat lens can't send a genin to a stat that doesn't count.
  `lensStat` (`sensei/read.ts`) is generalised from the character to a trainee. Built:
  `lensPick` (`sensei/lens.ts`) takes a trainee (stats, talent, what they can't grow) and the
  candidates: the skills short of the grade, those already at D first when the gap is a skill
  at C. A lens with nothing of its kind among them (most lenses read the body and mind, the
  rounded standard counts skills) leaves it to the nearest. `lensStat` over everything stays
  for once you are ready.
- **Nothing is stored.** The shortfall is read from the stats each time, so the save gains
  nothing and nothing can fall out of step.

**Whose standard.** Each genin is steered by their own sensei: yours for your teammates, and
the specialist default for anyone else. Built: the save keeps no sensei for other teams, so
"theirs when the cast has one" never applies yet. Your
exam is still judged by your sensei, who does the vouching. So a would-be replacement from
another team may have been steered towards a different shortfall than the one your sensei
names. That is in keeping with the world.

### The day's drills

`dailyRegimen` keeps four sessions; one moves from the specialty to the shortfall's stat, so the
specialty keeps three. Built, unlike the plan: the weekly lesson also goes to the goal (the
sensei's specialty once the teammate is ready). The goal drill alone took genin to just short
of C and left them there, since practice alone slows to a tenth of its pace at the edge of C
(`SOLO_EFFICIENCY`); a teacher is what gets anyone past it, as your sensei's sessions do you.
It also fits decision 2: the sensei who sets the goal teaches it. The rival's drive
scales the whole day, the goal drill included.

The regimen stays a hash of the seed, the day and the person, so it never touches the Rng.
`caughtUp` reads each day's stats, so the goal follows them as they grow. It looks up the
sensei, their ways and the limits once, before the day loop, as `weeklyLesson` does now.
`fighterTypeOf` is then called every catch-up day for every genin, so step 1 makes it score each
type once: today its `reduce` scores the running best again at every step.

### Fights and jobs

`fightGrowth.ts` today writes only to you. Step 3 pulls out a pure lesson: a fighter's outcome
against the foes, as a stat change. Then you go through `growCharacter` and each crew member who
fought goes through `trainPerson`. The crew's lesson comes in the same report and at the same
moment as yours, as part of the fight's events (CLAUDE.md, "Order is a contract"). A job with no
fight gives no growth. Built: the crew's lesson is applied in `growFromFight`, with yours, as the
fight is settled; the journal entry names who learned.

### What you see and what you can do

- A teammate's profile (`views/personFacts.ts`) gains one line from the shortfall: "Working on
  chakra control (D; their sensei wants C)".
- A session with a genin in their goal stat (`trainWith`) is worth `GOAL_SESSION_BONUS` of an
  ordinary one to them. It starts at 1.5.
- The exam notice ("Saya isn't ready: she needs chakra control…") points to her profile, so a
  refused player has something to do.

### Tests

- **The invariant:** every genin can train everything they are judged on. For every genin in the
  benches' saves, every unmet need has a way their drills reach within their limits, or the genin
  is listed as a decision-6 case. Built (`peerGrowth.test.ts`): every generated genin of both
  packs who falls short, under either standard, has a stat to work, leaving out a clan's hive.
- **Pace, fast** (in `npm test`): time alone, `peopleGrown` over 175 days for the original pack's
  years. Built as `src/test/pacing/teammates.test.ts`, six saves and both senseis offered: floors
  that may only rise until step 4 reaches decision 4.
- **Pace, full** (`src/test/pacing/teamsToExam.ts`, one `toExam<seed>.test.ts` per save, about forty
  seconds side by side, a nightly candidate): the
  report's 24 runs with the keen player. Built in step 4, once there is a target it can hold. It replaces the report's scratch test.

The pace is tuned only by the goal drill's share and `GOAL_SESSION_BONUS`, never by lowering the
C bar.

## Steps

Each step is one pull request, under 800 changed lines without tests and goldens. Each one
reruns the pace tests and updates the goldens.

1. **The goal drill (built).** The shortfall replaces `readinessGap` and `readinessFocus`, and
   `assignedStat` reads it for a specialist. One drill, and a teammate's weekly lesson, go to the
   shortfall's stat. The invariant and the fast pace test are added. Decisions 15 and 27 change
   in `.claude/rules/`. Measured over six saves and both senseis: teammates ready by the third
   exam went from 7 of 24 to 15, and whole teams from 0 of 12 to 5. The rest are slow or
   ceiling-bound in what they are judged on (decision 6) and step 4's tuning.
2. **The rounded lens over a trainee (built).** A rounded sensei's lens picks among the skills
   that close the gap, for your teammates' goals and your assignment alike; your assignment
   reads the shortfall under either standard, and the lens over everything once you are ready.
3. **Fights teach the crew (built).** The pure fight lesson, applied to you and to each crew
   member. Built: a crew member's lesson reads their own work in the fight (techniques, blows,
   footwork, the hits they took, the chakra they paid) against the same foes; the job's leader
   or sensei learns nothing. Those who visibly learned are named in the fight's journal entry.
4. **What you see, and tuning (built).** The profile line, the goal-session bonus and the
   notice's pointer. Then the drill share and the bonus are set to decision 4's targets, and the
   full pace bench is added. Built: two of four drills go to the goal (three slowed some genin,
   their specialty starved); the bonus stays 1.5, since the pace benches play time alone. Over
   six saves and both senseis, every teammate whose talent reaches C is ready by day 113, the
   gifted by day 36 to 50: 18 of 24, and whole teams 6 of 12, by the third exam. The other six
   stop just short of C in the one stat their kind needs (decision 6). The full bench
   (`teamsToExam.ts`) has the keen player nominated by the second exam
   in 16 of 24 runs (the rest drill an art their sensei's standard doesn't count) and a whole
   team able to sit by the third in 7 (none before).

5. **Judged as a kind they can become (decision 6, first part; built).** The six of step 4 were
   not short of C by talent: their stats fitted a kind whose need their limits cap (a close
   fighter with a speed limit of 11.5), so the goal never moved. Now `fighterTypeOf`, given
   what a fighter can reach, weighs only kinds whose every need has a way within their limits,
   and falls back to all kinds when none can be reached. You are read the same way
   (`yourShortfall`), so your exam blocker and your assignment name one kind. Over six saves
   and both senseis, teammates ready by days 119, 175 and 231 stay 18 of 24 each; the three
   who never got ready (each under both senseis) are ready at days 246 to 288, past the third
   exam, since their new goals start at E.
6. **The swap once held back (decision 6, second part; built).** "The second exam" counts
   from the team's own story, not the calendar (the original pack also holds one a week after
   graduation): an exam day that passes while your sensei had put you forward and a teammate
   couldn't sit is remembered (`exams.heldBack`), and from then on a sensei who won't otherwise
   hear of a replacement relents for a teammate who isn't ready, never for one who is ready but
   unwilling (that is yours to mend). They find the genin to sit in themselves, any who is
   ready: the keen player of the bench makes no friends among other genin, so a swap that
   waited on one never came. Over six saves, both senseis and four focuses (48 runs), a team
   able to sit, as it stands or with a swap: day 119, 12 to 18; day 175, 18 to 34; day 231,
   20 to 37. The rest are players not yet put forward, or put forward for the first time.

Left for later: the village changing over the years (`plan/parked.md`).
