---
paths:
  - "src/systems/combat/rules/{breath,chakra,worth,gather,chains,body,bodyArts,escape}*.ts"
  - "src/systems/vitals/**"
  - "src/systems/combat/engines/plan/{effort,gather,resting,repertoire,chaining,struggle,holding,paying,tiring,worth,recovery}*.ts"
---

# Combat: breath, chakra, cost and holds

How it works is in `docs/reference/combat-costs.md`. Read it before changing these files.

**Decision 16, continued: breath.**

A **body move** (plain taijutsu or a plain kenjutsu weapon form: no element, no Gate, nothing
`moulded`) costs **breath**, not chakra (`rules/breath.ts`: a pool set by stamina, a little back
each exchange, shown as a meter), so it is thrown under a seal and after chakra runs dry; ask
`effortOf` (`plan/effort.ts` in the engine) for any cost, never `chakraCost` alone.

**Decision 16, continued: what a technique costs.**

A technique costs **what it does, never its rank** (`rules/worth.ts`, `chakraWorth`,
`docs/design/combat-ai-plan.md` Part 13c): each effect's power by what its verb does to a fight (a
turn taken from the target worth more than harm), more for a sure or lethal one, and steeply more
for the ground it covers (`AREA_REACH`: small ×2, wide ×4, vast ×12), so a vast blast costs more
than most people hold; an authored `chakraCost` may ask more, never less, and control takes up to a
third off (`chakraCost` in `rules/body.ts`). A plain body move still pays breath, a moulded one (a
kick wrapped in wind) chakra.
