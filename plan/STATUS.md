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

**Building the combat AI model**, `docs/design/combat-ai-plan.md` Part 2b, in the order of
the pull requests listed on 21 December (seven stages). MJ said go on 21 December. Each step is
its own pull request, stacked on the one before, so they merge in order. How each one changes
thinking foes is measured locally with `npm run test:thinking` (never in the pipeline) and written
in the pull request and `docs/design/research/thinking-foes-findings.md`.

- Stage 1, fixes and fairness: the race counted body by body, so a summon arriving or leaving
  isn't counted as healing or harm (#397); the planner looking ahead with only what the
  fighter could know (`mind/planner/fair.ts`).
- Stage 2, the score: what each side has left and the state it's in (`standing.ts`), ground and
  knowledge (`ground.ts`, `knowledge.ts`), threats in hand (`threats.ts`), objectives only
  weighting the score (`proposals.ts` removed), the estimate of how the race ends where the look
  stops (`outlook.ts`). Built and being measured. Purpose and appetite for risk wait for MJ's
  answer on purposes (Part 14, question 9).
- Stage 3, the search: a shortlist ordered by a glance in the engine instead of a fixed estimate
  (built, being measured, done before removing `proposals.ts` so dry casters keep gathering);
  then letting the search decide (loosening the hold of the move the fighter would make anyway),
  then searching the rest of the turn: the target, then the ready defence and the hold-off kept
  between rounds (all three built; the hold-off is the last).
- Stages 4 to 7: predicting replies and commitment, temperament as weights, the team layer and
  everyone thinking with one mind, then the player's controls.
- Side track: clickable mockups of three levels of player control for MJ to try, and two check
  benches (a sharp mind beats a dull one; how well foes predict).

Before this, done: engagement groups, all five stages of `docs/design/engagement-groups-plan.md`
(merged). Before that, steps 1 and 2 of `docs/design/genin-growth-plan.md`; its **step 3**, fights
teach the crew, is next on that road.

## Waiting for MJ

- Confirm or change the goal above.
- Decide on the three recommendations given on 17 December: benches nightly, no save migrations
  until real players, removing the Classic and Deck engines.
- Decide on item 2 under "missing or at risk".
- Engagement groups, spread: each technique's spread was set by one rule from what it does
  (see the plan's stage 4) and spot-read, not judged one by one; worth a skim of the techniques
  you know best. Instinct still reckons a splash or an area against one foe, so it doesn't see
  the teammates standing in the group it lands on (they take it softened). A bench team built on
  sweeps wins 0 in a hundred where it won 15, mostly because its sweeps no longer reach every foe.
- Engagement groups, walls: 32 substitutions that raise a barrier declare a wall (23 small, 9
  big; the original pack's walls are all small, since none is high-level), judged from each one's
  description. Walls barely fire in the benches: a teammate's wall shelters only against an attack
  from outside the group, and the minds choose a ready defence for themselves, so they never keep
  one up for a mate's sake (3 to 9 shelters in 60 fights, no bench row moved). Should a mind
  standing in a group with mates value a wall more? That would be a change to the minds.
- Combat AI build: merge the stacked pull requests in order, starting with #397. Three
  questions in `docs/design/combat-ai-plan.md` Part 14 hold later steps: what purposes a fighter
  can fight for (question 9), what enables feints (question 2), and composure (question 10). The
  control mockups, when they land, need your feel-test before the player's controls are built.
- The out-of-date lines listed in #374: the roadmap in `CLAUDE.md`, README (gear adding to stats, a
  fight-style picker, Travel "coming soon", "S kage"), the two "Add a technique" recipes.

## Decided

- 21 December, Claude (engagement groups, stage 5c): the watch stage draws the field as the round
  began until its beats have played, with each beat's one distance stamped on its head. Left for
  later: the paper slip's ink tokens set on `.paper-sheet` itself rather than per slip in
  `fight.css`.
- 21 December, Claude (stage 5e): a card's cost is a field of its own (`CombatOption.effort`,
  `cardEffort`: a technique's chakra or breath, a dispel's chakra, the breath a defence commits),
  and no card's words carry it any more (`cardDetail`); the plan rows, the cards you could add
  and the defence pickers show it in its pool's colour (`EffortTag`). Numbered keys for the plan's slots
  (the mockup's "1 to 4") were not added: the plan screen takes Enter only, and the fight-screen
  plan asks only for the keys the screens already take.
- 21 December, Claude (stage 5d): stage 5 grew a fifth part, 5e, for the plan screen on a wide
  window and costs as a field. The incoming stop shows your ready defence without a chance: the
  round is already fought, and its odds were never worked out for the screen.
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
- 21 December, MJ: the fight screens get the look in `docs/design/fight-screen-plan.md`, the
  game's materials made brighter and bolder, in fight scenes only. The slice after engagement
  groups is design: one visual language for the whole app, in layers (the game, each kind of
  place, each country).
- 19 December, left to Claude by MJ: a teammate's weekly lesson goes to their goal (step 1;
  without it genin stall just short of C). A specialist sets your work from what you are
  missing until you are ready, as decision 2 says; their own lens (Gōran's best art, Akari's
  hidden gift) shows once you are. Their character still shows in their words, formats, rewards
  and read. Revisit if play shows senseis feeling alike.

## Noticed but left alone

- Many design plans' status lines are wrong; `plan/parked.md` says which, without changing them.
