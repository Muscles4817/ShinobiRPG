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

1. **No team can enter the exam.** Investigated in
   `docs/design/research/nomination-timing.md`: in 24 headless runs (four focuses, three seeds,
   both senseis offered) no team entered any exam in 300 days. You are nominated at days 58–91
   with most focuses, but teammates were judged on needs their training never works. Step 1 of
   `docs/design/genin-growth-plan.md` (the goal drill) fixes most of it: over six saves and both
   senseis, teammates ready by the third exam rose from 7 of 24 to 15, whole teams from 0 of 12
   to 5. The rest have little talent in what they are judged on (decision 6) or need step 4's
   tuning.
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

**Engagement groups**, all five stages of `docs/design/engagement-groups-plan.md`, approved by
MJ on 20 December 2026 to be built in one unattended session. One pull request per stage; MJ
let each be merged once CI is green, so each stage branches from main after the last merged.
After it, back to step 3 of the genin growth plan.

- Stage 1, state and coherence: built and pushed, not yet green (`plan/groups.ts`, the group
  bench). Still failing: the rows bench ("the front row takes the blows meant for the back":
  in one line the archer now shares the player's patch, so the player takes more there; the
  test reads only the player's health), the matrix pair puppeteer>counterer (a puppet makes it
  two on one), and the App smoke test "forms a team, then talks to someone who is here" (not
  yet looked at; may be load-flaky). One-on-one goldens unchanged; only a 4v2 mission golden
  moved, read and right. A draft of stage 2 (`engagement.ts`) is not committed yet.
- Stages 2 to 4: next, in order.
- Stage 5, the screens: waits for MJ. Another session is adding design mockups to the plan
  for a combat UI redo; build the screens from them once that is merged.

Before this, done: steps 1 and 2 of `docs/design/genin-growth-plan.md`. One of each genin's daily drills,
and a teammate's weekly lesson, go to what they are judged on; your sensei sets your assignment
from the same answer, a rounded sensei's lens choosing among the skills that close the gap.
Next: **step 3**, fights teach the crew.

## Waiting for MJ

- Merge step 1 (#378), then step 2. Step 1 also carries the genin growth plan itself: #377 was
  merged into the report's branch after that branch had gone into main, so the plan never
  reached main.
- Confirm or change the goal above.
- Decide on the three recommendations given on 17 December: benches nightly, no save migrations
  until real players, removing the Classic and Deck engines.
- Decide on item 2 under "missing or at risk".
- The out-of-date lines listed in #374: the roadmap in `CLAUDE.md`, README (gear adding to stats, a
  fight-style picker, Travel "coming soon", "S kage"), the two "Add a technique" recipes.

## Decided

- 21 December, Claude (engagement groups, stage 1): groups are read from the distances (foes
  standing close, joined), not kept as a field of their own. The distances stay the one source of
  truth, so the two can never disagree, and an old save needs no migration: `regrouped` rebuilds
  its groups from the close pairs, capped, as an exchange opens. A newcomer to a group stands
  from everyone outside it where the group stands; one who leaves stands as far as their move
  took them from it, else at mid.
- 21 December, Claude: shadow clones take no place under the cap of three a side. They crowd
  round their maker (they already help their step); counting them, a clone-maker one on one
  would push their own clones out to mid.

- 20 December, MJ: fights with more than one a side get engagement groups
  (`docs/design/engagement-groups-plan.md`): a hard cap of three a side, turning your back
  draws a free strike unless the foe is busy, engaged fighters defend worse against attacks from
  outside, techniques get a spread, walls a size. The free strike, distraction and splash
  numbers are set from benches, not guessed.
- 19 December, left to Claude by MJ: a teammate's weekly lesson goes to their goal (step 1;
  without it genin stall just short of C). A specialist sets your work from what you are
  missing until you are ready, as decision 2 says; their own lens (Gōran's best art, Akari's
  hidden gift) shows once you are. Their character still shows in their words, formats, rewards
  and read. Revisit if play shows senseis feeling alike.

## Noticed but left alone

- Many design plans' status lines are wrong; `plan/parked.md` says which, without changing them.
