# What a review reports here

For `/code-review` and anyone reviewing a pull request. Report what would mislead the next
person or break a rule. Each finding names the file and line, what is wrong and what it would
cause. Rank them most serious first.

## Report

- **Broken rules**: any rule in `CLAUDE.md` (the structural rules and the definition of done
  included) or the area's file in `.claude/rules/`, enforced by a tool or not. Those no tool
  checks matter most, such as a fight value changed without its event.
- **Vague or misleading names.** A name that doesn't say what the thing is in game terms, says
  something it doesn't do, or reads like a different concept (`calc`, `data2`, `handle`, an
  `isReady` that also changes state).
- **Functions doing several jobs.** A function that decides and also changes state, or handles
  unrelated cases; one that needs "and" to describe.
- **The same rule in two places.** A formula, threshold or check written again instead of asked of
  its one owner (the gate, `effortOf`, `tagsOf`, `findPerson`), or two writers of one value.
- **Work the task didn't ask for.** Changes outside the pull request's stated task, new systems or
  options nobody asked for, refactors riding along, an idea that belongs in `plan/parked.md`, or a
  pull request over the size "How we work" sets, without a reason.
- **Saves and determinism at risk.** Anything that could lose or corrupt a save, or make the same
  state and action give a different result.
- **Real bugs.** Wrong results on inputs the game actually produces.

## Leave out

- Style and formatting (Prettier and ESLint decide them).
- Unlikely edge cases: inputs validation already rules out, states the game can't reach, sizes it
  never meets.
- Taste: a different but equally clear name or structure, comment wording, ordering.
- Problems that predate the change, unless the change makes them worse.
- Suggestions for more features or tests beyond what the task needs.
