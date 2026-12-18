# When a keen player is nominated for the chūnin exam

A report, 17 December 2026. No game code was changed. It answers item 1 of `plan/STATUS.md`:
why the pacing harness's keen player is not nominated by the second exam, and what to change.

## How it was measured

A scratch test (not kept) played 24 runs in the original pack:

- Seeds 11, 22 and 33.
- Each of the two senseis offered at team assignment (option 0 and option 1 of `senseiOptions`).
- Four focuses, each with its drill: taijutsu (`post-kicks`), ninjutsu (`seal-drills`),
  kenjutsu (`blade-forms`) and genjutsu (`lantern-watching`).

Each run was set up with `formTeam` in `src/test/gameFixtures.ts`, plus calming the rival. It then
played `playFocused` (`src/test/pacing/focusedPlayer.ts`) one day at a time for 300 days, with a
job every 2 days, teachers on and the assignment followed. Each day it recorded
`nominationBlocker` and `teammateBlocker`. On each exam day (63, 119, 175, 231, 287) it also
recorded `replacementCandidates` and the player's grades. The whole set takes about a minute.

Every sensei drawn was a specialist: Gōran, and the pool's showboat and iron-bell senseis.

## What it found

**No team could enter any exam in 300 days, in any of the 24 runs.** Teammates depend on the seed,
not on the focus. Each seed had at least one teammate who was never ready:

- Seed 11: one never ready; the other ready at day 163.
- Seed 22: neither ever ready.
- Seed 33: one ready at day 161; the other never ready.

| Focus    | You nominated (Gōran) | You nominated (pool sensei) |
| -------- | --------------------- | --------------------------- |
| Taijutsu | days 61–71            | days 66–74                  |
| Ninjutsu | days 75–91            | day 131, or never           |
| Kenjutsu | days 142–220          | days 123–191                |
| Genjutsu | days 58–64            | never                       |

### 1. Genin never train what they are judged on (the main cause)

A specialist judges a teammate by `teammateBlocker`: every need of the kind of fighter their stats
fit best (`fighterTypeOf`), at C. But a genin grows only through two things, and neither reads
those needs:

- `dailyRegimen` (`game/people/regimen.ts`): four sessions a day in their declared `specialty`,
  its support stat and one of strength, speed or stamina.
- For teammates, the sensei's weekly lesson (`weeklyLesson` in `game/people/progress.ts`), in the
  sensei's own specialty.

Their type comes from their stats, but their training comes from their specialty. Whenever a need
sits outside those few stats, it never moves:

- "Saya isn't ready: she needs **chakra control** at chūnin level (C), as a sealer." A sealer's
  support stat is intellect, so nothing a sealer does ever trains chakra control.
- Goro: "needs **taijutsu** … as a close fighter" under Gōran, and "the weapon art … as a
  marksman" under the iron-bell sensei. Each sensei's lesson pushes his stats towards a type
  whose art he doesn't drill.
- Shun: "needs **chakra control** …", then "**the speed or the eyes** to keep a fight at arm's
  length … as a ninjutsu fighter". Perception is trained only by a genjutsu specialty.

Decision 27's steer ("to what your kind lacks once your art is at C", `readinessFocus`) is given
to you alone, through `assignedStat` in `game/sensei/coaching.ts`. Teammates are held to the same
standard and have no way to meet it: readiness and growth disagree.

### 2. A replacement can't make up for it

`teamBlocker` refuses any replacement unless the sensei `toleratesReplacement`, and none of the
senseis drawn here does. Even when one does, the replacement must be a ready genin at bond
stage 2. Other genin grow by the same regimen, so ready ones should be rare.
`replacementCandidates` was empty at every exam in every run, but the harness never sets out to
befriend other genin, so this part isn't measured.

### 3. You are judged by the kind your stats fit, which may not be your focus

`fighterTypeOf` reads the player's stat line, not what they chose to train. The created character
starts with speed C and taijutsu D, so for months a genjutsu or kenjutsu player is judged "as a
close fighter" or "as a marksman":

- Genjutsu under the showboat sensei: "You need taijutsu at chūnin level (C), as a close fighter"
  at every exam up to day 287. The sensei never steers to taijutsu, because `readinessFocus`
  returns nothing while the type's first need (the art itself) is below C.
- Kenjutsu: "the eyes to aim … as a marksman" or "the speed and eyes … as a close fighter" until
  day 123–220.

This is decision 27 working as written ("judging them by the kind their stats suit rather than one
they picked"). But with this starting line, a stranger who picks an art is judged against another
one and is never steered to the art that's missing.

### 4. One thing not explained

Under the iron-bell sensei with a genjutsu focus (seed 22), the blocker at every exam was "Yukari
isn't sure you take this seriously. Keep the sessions he sets you." That is regard, not readiness.
The harness follows the assignment, so either it misses some sessions or regard falls for another
reason. This may come from the harness rather than the game; I didn't look further.

## Proposals

1. **Every genin trains towards their next unmet need (recommended).** Add one ungated function
   in `game/exam/readiness.ts`, "next need": `statForNeed` of the first of `unmetNeeds`, the art
   included. Give one of `dailyRegimen`'s four daily sessions to it, for every genin whatever
   their sensei: teammates, would-be replacements and rivals alike. Use the same function for a
   specialist's steer of your assignment. That ends the showboat case in finding 3, which
   `readinessFocus` skips today because it returns nothing while the art is below C.
   - This is one rule where all genin growth starts, not a special case for teammates. The
     weekly lesson stays as it is.
   - `driven` in `caughtUp` already reads the day's stats, so the need is computed from them each
     day.
   - Needs decision 15's text to change ("Genin train every day…").
2. **State the invariant and test it:** "every genin's training can reach every need of their
   type." Check it across the benches' genin, so this can't come back.
3. **Rerun the 24 runs above afterwards.** The target is both teammates ready by the second or
   third exam (day 119 or 175). The goldens and pacing benches will move.
4. **Look at the iron-bell regard case** with a harness that logs sessions kept and missed,
   before changing anything.

Not proposed:

- Letting a sensei accept a replacement after a missed exam, or judging teammates on the
  `rounded` standard. That treats the symptom.
- Lowering the C bar or the job count. Your own nomination already comes at the first or second
  exam with most focuses (table above). The wait comes from the team.
