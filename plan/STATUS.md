# Status

Read this first. It is kept fit for a new session to take over at any time: whoever finishes a
task updates it in the same pull request.

## Current goal

**A stranger can play the original pack from graduation to the end of the chūnin exam, on
desktop, without getting stuck or confused.** (Proposed 17 December 2026; MJ to confirm.)

### What already works towards it

Checked by the test suite and a headless play-through on 17 December (a scratch test, not kept,
driving real `dispatch` actions in the original pack; the run's figures are in the pull request
that added this page):

- Creation, team reading, sensei choice, the chakra paper and the sensei's first test all play
  through (`formTeam` in `src/test/gameFixtures.ts`).
- Daily life holds up for months: the pacing harness's keen player (`src/test/pacing/focusedPlayer.ts`,
  taijutsu focus, sessions kept, the standing job every other day) lived to the second exam
  without a stuck scene.
- The exam plays end to end with the real fight engine. From a save made ready by
  `examDay()` (`src/test/examFixtures.ts`), choosing "Read the question closely" on the paper,
  scouting each forest encounter and going in head-on, and fighting every bout with the plan as it
  stands: paper passed, the forest fights won, two of three tournament bouts won, promoted.
- Other roads to chūnin exist (a field promotion, an arc's recommendation, the sensei's word after
  a year: `game/exam/routes.ts`); not played through here.
- Desktop has its own arrangement of every screen (`.claude/rules/ui-wide.md`) and an Electron
  shell (`docs/desktop.md`).

### What is missing or at risk

1. **The nomination may come too late for a stranger.** The same keen player was refused at both
   of the first two exams (day 63 and day 119). At the first, their sensei (a specialist) judged
   them not ready: "You need the speed and eyes, or the ninjutsu, to get in close safely at chūnin
   level (C), as a close fighter" (speed C, perception D). At the second, a teammate wasn't:
   "Asuka isn't ready: they need the eyes to aim at chūnin level (C), as a marksman." The player
   can't fix a teammate's readiness; whether a replacement is offered depends on the sensei. The
   next exam after that is day 175. This may be intended pacing, but it needs a decision.
2. **The paper's highlighted answer can end the exam.** "Work it out" (intellect) is the primary
   choice on every question, even for a player whose perception is far better. With intellect E it
   failed all four and the exam ended at the first stage; "Read the question closely" passed.
3. **Nothing yet says the whole road reads clearly to a stranger.** The curriculum tells each
   thing once before it matters (decision 27), but no one has checked the first two game months
   as a newcomer would.

### What can't be told without playing

- Whether a newcomer knows what to do each day, and why the nomination is refused, from the
  screens alone (the blocker text above is clear in words; where it shows and how often is not).
- Whether the plan-and-watch fight screen is understood on first contact, and how long a fight
  takes in real time.
- How long the road to the exam feels in play, at the pace a person clicks.
- The desktop app itself (Electron) on Windows: install, saves kept, window close during a save.
- Whether any scene the scripted player skips past (rival provocations, the day's sheet, reports)
  holds a stranger up.

## Current task

None chosen. Proposed next: **find out why a keen player is not nominated by the second exam**
(item 1 above): play the readiness rules (`game/exam/readiness.ts`, `fighterTypes.ts`) against
the pacing harness for each sensei in the pool, report how long nomination takes, and propose
whether to change the rule, the sensei's assignment, or the replacement. A report first, no code.

## Waiting for MJ

- Merge the split of CLAUDE.md (#374) and this pull request.
- Confirm or change the goal above.
- Decide on the three recommendations given on 17 December: benches nightly, no save migrations
  until real players, removing the Classic and Deck engines.
- Decide on items 1 and 2 under "missing or at risk".
- The out-of-date lines listed in #374: the roadmap in `CLAUDE.md`, README (gear adding to stats, a
  fight-style picker, Travel "coming soon", "S kage"), the two "Add a technique" recipes.

## Noticed but left alone

- Many design plans' status lines are wrong; `plan/parked.md` says which, without changing them.
