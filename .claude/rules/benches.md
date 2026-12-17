---
paths:
  - "src/test/bench/**"
  - "src/test/pacing/**"
---

# The benches

What each bench holds is told with the rule it checks (see the index in `CLAUDE.md`).

**Decision 16, continued: the lethality bench.**

The bench (`src/test/bench`) asserts the lethality targets (equals fight two to three rounds and win
about half) and the content bench (`freshCharacterBench.ts`) a fresh character's real fights:
against an AI copy, the genin of their year and D-rank foes; retune the named constants there, not
by eye.
