---
paths:
  - "src/systems/combat/engines/plan/mind/**"
  - "src/systems/combat/engines/plan/{priority,kitSlots,whoPlans,drafting,planningMemory,planning,judgement,roles,fighterModel,reads,adapt,rethink,foeTeam,targeting,pacing,counterRead,fighterReads,roundReads,choose,intent,defaults,keepTrying,ownPlan,orders,readiness,footwork}*.ts"
  - "src/systems/combat/rules/familiarity.ts"
  - "src/ui/fight/useThinking.ts"
  - "src/game/views/noticed.ts"
  - "src/game/views/roundAdvice.ts"
  - "src/test/bench/minds.ts"
  - "src/test/bench/planner*.ts"
  - "scripts/test-thinking.mjs"
---

# Combat: plans and minds

How it works is in `docs/reference/combat-plans.md` (plans, defences, foes' judgement) and `docs/reference/combat-minds.md` (reading the fight, choosing, thinking ahead). Read them before changing these files.

**Decision 16, continued: the player's plan.**

**The player's plan is theirs**: the kit never plays itself for the player (no set-up, ladder step
or summoner's call they didn't slot; `kitPlay` in `plan/priority.ts`) unless they only watch, and
their default plan slots those moves where they can see them (`plan/kitSlots.ts`); a turn of theirs
that plays something they never slotted (a blow improvised, a look round with no one in sight) is
stamped with why (`Play.offPlan`, the told line's `offPlan`).

**Decision 16, continued: what kind of fighter someone is.**

**What kind of fighter someone is** is read once, from their kit, by one model
(`plan/fighterModel.ts`): every wounding card weighed by what it does against an equal (`cardWorth`,
every effect, never a first effect's power, never crowding) and only as far as a full tank pays for
it, giving their **lean** (where the kit's attacks mostly reach: zoning reads it), their **home**
(the lean, unless their worth is clearly elsewhere: movement, a default plan's `keepAt`,
keep-trying, team stances, the mind's identity and the planner read it), their signature cards and
their finishers.

**Decision 16, continued: thinking ahead.**

**Foes think ahead** in every fight (`mind/planner/`, `withThinking`; in a bout only watched, your
side too, and anyone thinking plays what they announce, `byIntent`): before every exchange they play
their options out in the engine and play what scores best, the move they'd make anyway being one
of the options (`docs/design/research/thinking-foes-findings.md`; until December 2026 it was kept
unless a plan beat it clearly, `planner-foes.md`). How a thinking fighter chooses is the search, never a rule
for a situation (see the structural rules in `CLAUDE.md`). A fight's steps are played in a Web Worker off the page's
thread (`ui/fight/useThinking.ts`, `dispatchAlone` rebuilding the context from the state). Tests and
the pipeline play every fight by instinct (the test runner's engines, `defaultEngines`; a bench's
own setups, `CombatSetup.instinct` through `src/test/bench/minds.ts`): thinking is run locally with
`npm run test:thinking`, never in the pipeline, and what it shows is kept in
`docs/design/research/thinking-foes-findings.md`.
