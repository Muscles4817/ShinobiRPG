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
   with most focuses, but teammates were judged on needs their training never works.
   `docs/design/genin-growth-plan.md` fixes most of it: every teammate whose talent reaches C is
   now ready by the second exam, and a whole team can sit by the third in 7 of 24 keen runs.
   The rest are slow genin (decision 6: now judged as a kind they can become, ready by days
   246 to 288) or a player drilling what their sensei doesn't count.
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

Done: all four steps of `docs/design/genin-growth-plan.md`. Two of each genin's four daily
drills, and a teammate's weekly lesson, go to what they are judged on; your sensei sets your
assignment from the same answer; crew members learn from fights beside you; a teammate's
profile says what they are working on, the exam notice links to it, and a session with them in
it helps them most. Every teammate whose talent reaches C is ready by the second exam, and a
whole team can sit by the third in 7 of 24 keen runs (none before). Next: MJ's call on what
remains (below).

## Waiting for MJ

- Merge step 3 of the genin growth plan (#380), then step 4.
- Merge decision 6: its first part (a fighter judged as a kind they can become, #386) after
  step 4, then its second (a sensei who keeps a team together relents once it has been held back
  from an exam, and finds a genin to sit in).
- A keen player drilling an art their sensei's standard doesn't count (a blade under a sensei
  who wants a close fighter's way in) isn't nominated by the second exam (8 of 24 runs).
  Whether that reads clearly in play, or needs steering, is a play question.
- The full pace bench (`src/test/pacing/toExam*.test.ts`) adds about forty seconds of three cores
  to `npm test`: keep it there, or nightly with the other benches (the 17 December
  recommendation)?
- Confirm or change the goal above.
- Decide on the three recommendations given on 17 December: benches nightly, no save migrations
  until real players, removing the Classic and Deck engines.
- Decide on item 2 under "missing or at risk".
- The out-of-date lines listed in #374: the roadmap in `CLAUDE.md`, README (gear adding to stats, a
  fight-style picker, Travel "coming soon", "S kage"), the two "Add a technique" recipes.

## Decided

- 19 December, left to Claude by MJ: a teammate's weekly lesson goes to their goal (step 1;
  without it genin stall just short of C). A specialist sets your work from what you are
  missing until you are ready, as decision 2 says; their own lens (Gōran's best art, Akari's
  hidden gift) shows once you are. Their character still shows in their words, formats, rewards
  and read. Revisit if play shows senseis feeling alike.

## Noticed but left alone

- Many design plans' status lines are wrong; `plan/parked.md` says which, without changing them.
