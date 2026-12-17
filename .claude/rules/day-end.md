---
paths:
  - "src/game/daybook/**"
  - "src/game/views/dayEnd*.ts"
  - "src/game/views/dayHooks.ts"
  - "src/game/views/dayDiary.ts"
---

# The end of the day

## Decisions (their numbers are kept)

30. **Days end with a sheet** (`docs/design/day-end-plan.md`). The day's record
    (`GameState.daybook`, `game/daybook/`) is closed by `noteDayEnd` (a happening after each
    action), so a day ends the same way whether you slept (`sleep`, `takeRoom`) or pushed on
    through the night. What has a **fact** is read from the day's facts (`GameState.facts`,
    `game/facts/`: written by the one function that makes the change, `recordFact`; a wound
    taken by `inflict`, each injury with its own `instance`, a job done by `afterStage`), never
    from a dawn-against-night comparison; which facts the sheet tells is `onTheSheet`, an
    exhaustive switch. What grows by degrees (stats, bonds, finds, the purse) is still a snapshot
    taken at dawn (`openDay`) and compared at the next (`closeDay`). A new day lets the facts of
    the days before go, once your sensei has settled them. Days on a job, a journey or an exam aren't kept (the debrief tells them). The sheet
    (`views/dayEnd.ts`) shows only the sections something happened in, each kind of change with
    its own look (moments sealed, growth as a grade bar, people with what getting closer opens
    next, finds as tiles, the purse as ledger lines read from the record's ryo chips), and the
    day ahead as plaques (`views/dayHooks.ts`). `settings.dayEnd` picks the full sheet, a morning
    slip or nothing.

## Recipes

- **Add something to the end-of-day sheet:** a change the dawn snapshot can see goes in
  `DayStart`/`DayEnd` (`game/daybook/state.ts`, with a save migration) and its row in
  `views/dayEndRows.ts`; a reason to come back tomorrow is a hook in `views/dayHooks.ts`, read
  from the rule that makes it true.
