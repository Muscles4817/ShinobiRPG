# CLAUDE.md

Guidance for anyone (human or AI) changing this codebase. Read it before writing code.
Rules marked **(enforced)** fail CI if broken; the rest are enforced in review.

## What this is

**Shinobi RPG** — a text-based shinobi life-sim RPG. It is a **desktop game first**: a deep game
sold as a paid desktop release (only the `original` pack ships in it), built as an offline-first
web app that also plays in full on a phone. Original setting: Tōrōgakure, the Village Hidden Among
Lanterns. Stack: TypeScript (strict), React, Vite, vite-plugin-pwa, Vitest.

Roadmap (milestones): **1. vertical slice** (done) → **2. people & relationships** (done) → 3. progression (ranks, elements, spirits) → 4. world & travel → 5. branching paths (rogue / Kage)
→ 6. depth. Combat has settled on Plan & Watch; other styles are shelved (see decision 16).

The game ships **content packs** (whole settings). `naruto` is a fan pack for personal play;
`original` is the game's own world and the only one a public release may contain.

## Commands

```bash
npm run dev            # local dev server
npm run check          # EVERYTHING CI runs: typecheck, lint, format, arch, test, build
npm test               # unit + integration + UI smoke tests
npm run arch           # module-boundary check (dependency-cruiser)
npm run check:release  # release build without fan packs, verified free of fan names
npm run format         # auto-format with Prettier
npm run desktop:dev    # the desktop app (Electron) on the Vite dev server
npm run desktop:start  # the desktop app on the release build
npm run desktop:dist   # package the desktop app from the release build (docs/desktop.md)
npm run mobile:sync    # phone app: checked release build copied into android/ and ios/
npm run mobile:android # open the Android project in Android Studio (mobile:ios: Xcode)
```

Run `npm run check` before every commit. Nothing merges unless it is green.

## Architecture

```
src/
  core/       Game-agnostic utilities: seeded Rng, Result, math. Knows nothing about the game.
  systems/    Self-contained domain modules. Pure functions over their own slice of state.
    time/ stats/ vitals/ wallet/ housing/ techniques/ missions/ combat/ standing/ journal/
    modifiers/ profile/ bonds/ inventory/ cooking/ travel/ collections/
  content/    Content schema, validation and the pack registry.
    packs/<id>/   One complete setting: locations, places, techniques, missions, text…
  game/       Composition layer: GameState, player actions, mission flow, save/load, view models.
  platform/   Device adapters: where the save, settings and editor stores live (browser storage,
              or a native shell's files through a StorageBackend; chooseStores picks at boot).
  ui/         React. theme/ (tokens), art/ (SVG icons & backdrops), audio/ (synth & music), components/, screens/.
  main.tsx    App composition root: picks platform adapters and the game context.
electron/     The desktop app's shell (Electron main process and preload; its own tsconfig, built
              to electron/dist). Serves the release build from app://game, keeps each slot as a
              file in the app's data folder; the page reaches it only through window.shinobiNative
              (platform/electronBackend.ts). Its code never imports src/. See docs/desktop.md.
android/ ios/ Phone app (Capacitor): generated native projects, committed; they ship only the
              release build (capacitor.config.ts `webDir: dist-release`). See docs/mobile.md.
```

### Dependency rules (enforced by `npm run arch`)

```
ui ──► game ──► content ──► systems ──► core
```

- `core` imports nothing from the project.
- `systems/*` import only `core` and **other systems' `index.ts`** — never their internals,
  never `content`, `game`, `ui`, or React.
- `content` imports only system public APIs (for types). It is data, not logic.
- `game` imports systems via their `index.ts`, plus `content` and `core`. Never `ui`/`platform`/React —
  the whole game must run headless (tests prove this).
- `ui` imports **only `@/game`** (its `index.ts`). Never systems or content directly.
- `platform` imports only `@/game`'s public API.
- No circular imports. No orphan modules.

### Key design decisions

1. **State is one immutable, JSON-serialisable `GameState`** (`src/game/state.ts`). Each field is a
   slice owned by one system. Never mutate; return new objects.

<!-- decision 3 -->

3. **Determinism.** Randomness only via the `Rng` passed into `perform`; its state is stored
   in `GameState.rngState`. Same state + action ⇒ same result. `Math.random`/`Date.now` are
   lint errors **(enforced)**.

<!-- decision 8 -->

8. **No setting names in code.** Every name, place and line of setting-specific text comes
   from the active `ContentPack` (`SettingText` covers engine wording such as sleep and hospital
   lines). Code may reference ids only through content, never hard-code `'konohagakure'`.

## Code quality rules

### Structure

- One concept per file. **Files ≤ 300 lines (enforced)**; split before you hit it.
- Every module folder exposes a deliberate public API through `index.ts`; everything else is private.
- Functions do one thing: **complexity ≤ 15, nesting depth ≤ 3, ≤ 4 parameters (enforced)**.
  Group related parameters into a named object type rather than adding a fifth.
- Prefer pure functions `(input) => output`. Side effects live only in `ui/` and `platform/`.
- Put logic in the lowest layer that owns it: formulas in systems, orchestration in `game`,
  presentation in `ui`. If the UI is computing game rules, move it into a view model.

### Structural rules (design these in from the start)

- **One source of truth, one writer.** Every value the player sees comes from one place and is
  changed by one function. Never rebuild state backwards from text, logs or end results.
- **Order is a contract.** Anything replayed or shown step by step (a fight, a day, a journey) is
  an ordered list of events, each carrying the changes it causes; the screen folds them in order
  and never reads ahead. A new mechanic that changes a value emits its change at the moment it
  happens. (The fight screen broke this and drifted for months: `docs/design/event-stream-plan.md`.)
- **What reaches you declares where you must be.** Anything that happens to the player without
  their choosing is a happening with `needs` and an `otherwise` (`game/happenings/`), never a
  location test written inside it. (Rival challenges reached the player in another town because
  this was missing: `docs/design/happenings-plan.md`.)
- **Behaviour comes from declared data, not names or words.** If code checks an id, a name or a
  description's wording to decide behaviour, the data is missing a field or a tag: add it (as the
  technique tags did, `systems/techniques/tags.ts`).
- **Fighters decide by playing it out, never by a rule for a situation.** A thinking fighter's
  choice comes from the planner trying moves in the engine and keeping what scores best
  (`mind/planner/`). When fighters choose badly, fix what the search sees, for every fighter at
  once: which moves it tries (the shortlist, ordered by one general estimate), how it scores where
  a fight stands (`value.ts`), how far it looks. Never write a list of moves for a goal, a kind of
  foe or a moment ("facing a killer, try a hold, Evade, a step back"), and never copy an instinct
  rule into the planner. Objectives only weight the score. The instinct rules (`survival.ts`,
  `crowding.ts`, `resting.ts`, `setups.ts`…) are the fallback for fighters who don't think and
  for the test runner: they shrink as the search covers them, and gain a branch only where a new
  mechanic needs one for a fighter who doesn't think to use it at all. (Objectives proposing
  their own moves slipped past this: `docs/design/research/objectives-choose.md`.)
- **State the invariant, then test it.** For every pipeline, write down what must always hold
  (shown equals told; a cost is paid once; the fold of events equals the end state) and test it
  across everything the benches already play.
- **The second time a kind of bug appears, stop patching.** Find the structural cause, write it
  up and fix that, rather than adding another hint or special case.

### TypeScript

- `strict`, `noUncheckedIndexedAccess`, `exactOptionalPropertyTypes` are on. Don't weaken them.
- **No `any` (enforced).** Use `unknown` and narrow. Casts (`as`) only at true trust boundaries
  (deserialising a save, decoding an engine's opaque state), with a comment.
- **No `enum` (enforced)** — use string-literal unions (`as const` arrays when you need a list).
- **Named exports only (enforced).** `import type` for types **(enforced)**.
- Mark data `readonly`. Model alternatives as discriminated unions and `switch` exhaustively
  **(enforced)**.
- Expected failures return `Result<T>` (`core/result.ts`); `throw` only for programmer errors
  (e.g. an unknown id that validation should have caught).

### Naming & readability

- Names say what things are in game terms: `missionsCompleted`, not `mc`; `slotsUntilNextMorning`, not `calc()`.
- Tunable numbers are named constants at the top of the file (`HOSPITAL_FEE`), not magic numbers.
- Comments explain **why** or a non-obvious rule, not what the next line does. Every public
  module gets a short header comment describing its responsibility.
- Player-facing text lives in content or in the handler that produces it — keep it in one place.

### Testing

- Every system has a colocated `*.test.ts` covering its rules and edge cases.
- Game-layer behaviour is tested by dispatching actions (`src/test/gameFixtures.ts`).
- Use seeded `createRng(n)` for anything random; tests must be deterministic.
- A bug fix comes with a test that would have caught it.
- The UI has smoke tests (`ui/App.test.tsx`) for the core loop; keep them passing and add one
  for each new screen.
- **Golden transcripts** (`src/test/prose/goldens/`) are the game's text as the player reads it
  for fixed seeds (the first hours in each pack, a run of jobs, talk). A change to any player-facing
  text changes them: run `npx vitest run src/test/prose -u` and read the diff before committing.
  The **prose lint** (`src/test/prose/lint.test.ts`) holds the style measures and slips of
  `docs/design/prose-plan.md` to `budget.ts`: they may only get better, and a pass that improves
  them lowers the budget.

### Formatting & hygiene

- Prettier decides formatting **(enforced)**. ESLint must pass with zero warnings **(enforced)**.
- No dead code, commented-out code, or orphan files **(enforced for orphans)**.
- Keep dependencies few. Justify any new runtime dependency.

## Definition of done

1. `npm run check` (and `npm run check:release`) are green.
2. New behaviour has tests; boundaries respected without lint/arch exceptions.
3. Save compatibility preserved (migration + test if the shape changed).
4. Works on a wide window and at phone width (≈390px), and offline.

## How we work

- `plan/STATUS.md` holds the goal, the task and what waits for MJ: keep it fit for a takeover.
- One task per session and per pull request. Aim for under 800 changed lines, not counting tests,
  content and golden files; split anything bigger.
- New combat or technique systems need MJ's say-so first. Bug fixes are fine.
- An idea outside the current goal becomes one line in `plan/parked.md`, not code.
- Use subagents only for reviews, wide searches and long logs.
- At the end of a task, run `/simplify`, then `/code-review`, once each. Fix real problems only.
- MJ merges. You don't.

## Where everything else is

Decisions 1, 3 and 8 are above. The rest keep their numbers in `.claude/rules/`, loaded when you
open a file their `paths` match (by search or shell, read it first); explanations: `docs/reference/`.

| Decisions                           | Rule (`.claude/rules/`)                                                               | Reference (`docs/reference/`)                                                                                                                      |
| ----------------------------------- | ------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------- |
| 2, 4, 6, 9, 14                      | `game-layer`                                                                          |                                                                                                                                                    |
| 5, 16 (opening: engines)            | `combat-contract`, and `combat-telling` for how a fight is told                       |                                                                                                                                                    |
| 16 (the rest), 18 (gear)            | `combat-reach`, `-hits`, `-costs`, `-minds`, `-perks`, `-gear`, `retinues`, `benches` | `combat-space`, `-hits`, `-costs`, `-plans`, `-minds`, `-perks`, `-clones`, `-gear`, `companions`, `summons-and-minds`, `puppets`, `hives`, `dust` |
| 7, 11, 12, 16 (what a number means) | `content-packs`, `creation-and-growth`                                                |                                                                                                                                                    |
| 10, 26 / 13, 15, 31 / 20 / 23       | `travel` / `people` / `exams` / `mission-stories`                                     |                                                                                                                                                    |
| 17, 21, 22, 24, 25 / 18 (meals)     | `jobs-and-crews` / `cooking`                                                          |                                                                                                                                                    |
| 19, 32, 33 / 27, 28 / 29 / 30 / 34  | `village-life` / `senseis` / `sound` / `day-end` / `editor`                           |                                                                                                                                                    |
| none (recipes, UI rules)            | `techniques`, `foes`, `saves-and-platform`, `ui`, `ui-wide`, `ui-art`                 |                                                                                                                                                    |
