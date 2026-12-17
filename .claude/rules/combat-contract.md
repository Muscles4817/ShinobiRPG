---
paths:
  - "src/systems/combat/*.ts"
  - "src/systems/combat/engines/plan/engine.ts"
  - "src/systems/combat/engines/plan/state.ts"
  - "src/systems/combat/engines/duel/**"
  - "src/systems/combat/engines/deck/**"
  - "src/game/context.ts"
  - "src/game/fightStyle.ts"
  - "src/game/fightRecord/**"
  - "src/game/combatFinale.ts"
  - "src/game/views/combatLog.ts"
  - "src/game/views/fightStyle.ts"
---

# Combat: the contract and the engines

Decision 16 is long; its parts are listed in the index in `CLAUDE.md`.

## Decisions (their numbers are kept)

5. **Combat is behind a contract** (`src/systems/combat/contract.ts`). The game builds a
   `CombatSetup` and reads a `CombatOutcome`; the UI renders a generic `CombatView`; saves hold
   an opaque `CombatState`. Only the engine looks inside its own state. A setup has
   `allies` (teammates on team missions) who fight by a `stance` and take only the `orders`
   the game says your bonds have earned (`game/people/teamOrders.ts`); a fight's purpose (mission,
   spar) is game state (`people.sparringWith`), never the engine's concern. The player's
   choice is a `CombatChoice` (option id + optional target); the view may add `range`,
   `prompt`, `meters` and per-combatant `intent` (a foe's telegraphed next move, and only that; a dazed foe's says it loses the turn) `known` (the cards you know they hold, said apart from it) and `distance` (a foe's from you, your side's from the foe each faces), and options say their `kind` so one fight
   screen can lay out any engine. The fight is **told as events** (`CombatView.story`,
   `storyContract.ts`, `docs/design/event-stream-plan.md`): an ordered list of lines (`told`,
   each with whose turn it was, whom it names, its chips, the defences that reacted and whose,
   and why it went as it did, of whom) and the changes between them (`stand` where everyone stands
   as a stretch opens, `join`, `health` with its cause and by whom, `pools`, `status`, `fall`,
   `leave`), recorded where the values are set; folding them in order (`foldStory`) gives the
   fight as it stands at every point, and every reader (the watch screen, the plan screen's strip
   and advice, the log, sounds, the fight record) reads their fields, never the words. An engine may also `inspect` a fight (`CombatInspection`: each
   fighter as it holds them, the decision log of a traced fight, the rest of its state, as plain
   data) for debugging only; the game keeps the last fight whole as it is fought (`fightRecord/`,
   `noteFight`, a happening after each action: every event in order, everyone after each step, the fight laid open
   at its start and end), never in saves, and versus bouts are traced so it holds every choice
   with its reasons (`Decision.reasons`, never empty, written by the rule that weighed them: a
   plan's slot verdicts, a thinker's rule beneath its look and the look's values, a crowded cast's
   options, a defence rethought between rounds with its scores). After a bout it downloads as one JSON file (`fightRecordFile`).

16. **Fight styles are engines; Plan & Watch is the canonical one.** `GameContext.engines` lists
    every engine on offer, and today that is Plan & Watch (`plan-v1`) alone, so the fight-style
    picker is hidden. Classic (`engines/duel/`) and Deck (`engines/deck/`) are **shelved**: their
    code and tests stay and must keep passing, but they aren't offered, and new traits, tools and
    verbs need not reach them ("every engine" below means Plan & Watch). Tests that need a shelved
    engine inject it into the context. `settings.combatStyle` picks the one that starts new fights
    and `engineFor` routes to it. A fight in progress always continues in the engine whose id is in
    its `CombatState`, even a shelved one (`GameContext.shelvedEngines` keeps Classic routable for
    saves made mid-fight in it). What the player sets up in a style (Plan & Watch cards) comes back
    as an opaque `CombatOutcome.plan`, is kept in `settings.combatPlans` by engine id, and is handed
    to that engine's next fight as `CombatSetup.plan` (`startFight`); the engine validates it. The
    newer engines share `systems/combat/rules/` (range bands and reach, the elemental cycle, damage
    and resist formulas, the common `Body`), so styles differ in decisions, not maths.

## Recipes

- **Add or rewrite a combat engine (fight style):** implement `CombatEngine` in
  `systems/combat/engines/<name>/` on top of `rules/`, export its factory from
  `systems/combat/index.ts`, and add it to `defaultEngines()` in `game/context.ts`. It appears in
  the fight-style picker automatically (shown once more than one style is offered). No other code
  changes. Shelving an engine moves it to `shelvedEngines()` (if saves may be mid-fight in it) and
  migrates saves that chose it. The view tells the fight as events (`CombatView.story`,
  `storyContract.ts`); an engine that tells in lines reads them into events with the narration
  module. Narrate damage and healing with `harmLine`/`healLine` (`rules/narration.ts`) so the amount
  shows as a chip, never in the story.
  A fight that ends is kept as `combatFinale` (its last view) so the stage plays the final exchange
  before the result card; like a report, it never blocks play, and `leaveFight` closes it. Removing
  an engine or changing its id needs a migration for saves that are mid-fight in it or have it
  chosen.

How a Plan & Watch fight is told (the rest of this recipe) is in `.claude/rules/combat-telling.md`.
