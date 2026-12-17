---
paths:
  - "src/game/actions/**"
  - "src/game/happenings/**"
  - "src/game/facts/**"
  - "src/game/state.ts"
  - "src/game/context.ts"
  - "src/game/dispatch.ts"
  - "src/game/busy.ts"
  - "src/game/views/scene.ts"
  - "src/game/views/common.ts"
  - "src/systems/*/index.ts"
  - "src/test/gameFixtures.ts"
---

# The game layer: actions, happenings, facts, scenes

How change reaches the state. Root rules in `CLAUDE.md` still apply.

## Decisions (their numbers are kept)

2. **All change goes through `dispatch(state, action, ctx)`.** Player verbs are a discriminated
   union (`GameAction`); each has a handler with `check` (why not? — pure) and `perform`.
   The UI uses `blockerFor` to disable buttons with a reason. A verb that runs another goes
   through `performChecked` (`actions/compose.ts`), its own check asking the other's; a bare
   `.perform(` anywhere else in `game/` is a lint error **(enforced)**. **What the world does to
   you is a happening** (`game/happenings/`, `docs/design/happenings-plan.md`): a rival's
   challenge, a friend's gift, a ceremony, a day's healing. Each is an entry in one ordered list
   (around each action, `aroundActions.ts`; as time passes in `spendTime`, `timePassing.ts`, with
   a cadence: every stretch, once on a new day, or each day that ended) that declares its
   **needs** (`free`, `atHome`, `offDuty`, or `with` a person) and what happens **otherwise**
   (told which need failed: hold, lapse, or a different telling). The sequencer is the only place
   needs are asked, so a happening never tests where you are itself; the list's order is the
   order things happen in, pinned by a test, and `happenings.test.ts` keeps a month away from
   home free of anything that needs you there. **What happened is a fact** (`game/facts/`): a
   typed record written where the change is made, read by happenings, the day's sheet and your
   sensei (who settles a day by the `atHand` slots noted as it passed, never by where you stand
   at midnight), so nothing is found out by comparing states or reading words.
4. **Dependency injection via `GameContext`** (`src/game/context.ts`): content and the combat
   engine are injected, so tests can substitute them.
6. **The UI renders view models** (`src/game/views/`), not raw state. Activity lists are
   `ActionOption`s that already carry the `GameAction` to dispatch and the blocker reason.
9. **A save belongs to one pack.** `GameState.packId` is fixed at creation; the context is
   built from it on load. Ids are only unique within a pack.
14. **Scenes are derived from state.** `activeScene` decides what takes over the screen
    (fight › encounter › mission or journey › conversation › team assignment › chakra paper ›
    the sensei's first meeting). Anything that must happen before
    normal play (like team assignment) is a scene plus a `busyReason`, not UI-only logic.

## Recipes

- **Add a player action:** add a variant to `GameAction` (`game/actions/types.ts`), write a
  handler (`check` + `perform`), register it in `game/actions/registry.ts` (the compiler
  insists), expose it through a view model, add tests.
- **Add something the world does to you:** a happening, never a call added to `dispatch` or
  `spendTime`: write its rule as a function of the state (it doesn't ask where you are), add an
  entry to `AFTER_ACTION`, `BEFORE_ACTION` or `TIME_PASSING` (`game/happenings/`) at the point
  in the order it belongs, with its `needs` (does it reach you? then where must you be?) and its
  `otherwise` (held, lapsed or told differently when they fail), and update the order test.
- **Add a system:** create `systems/<name>/` with `<name>.ts`, `index.ts` (public API) and
  `<name>.test.ts`. Add its slice to `GameState` + `createNewGame` + a save migration.
