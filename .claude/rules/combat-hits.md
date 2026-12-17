---
paths:
  - "src/systems/combat/rules/{damage,avoidance,counters,commitment,pace,defence,size,lethal,conditions,eyes,will}*.ts"
  - "src/systems/combat/rules/verbs/use.ts"
  - "src/systems/combat/engines/plan/{avoid,counter,counterRisk,techniqueCounters,commitment,wound,wounding,survival,shelter,finishers,finisher,setups,braced,illusions,oneNightmare,crowding,crowdShape,trialShape,sizing,daze,weight,takingHold,conditions}*.ts"
---

# Combat: hits, defence and conditions

How it works is in `docs/reference/combat-hits.md`. Read it before changing these files.

**Decision 16, continued: health.**

**Health is 100 for every human-sized body** (`MAX_HEALTH`); creatures scale it with
`EnemyDef.healthScale`.

**Decision 16, continued: no ceiling.**

**No hit has a ceiling** (`docs/design/defence-plan.md`): a hit takes what the gap says, and the
chip shows what it took (`taken` in `plan/wound.ts`), so a blow far beyond a body ends the fight;
what stands between a fighter and that is what they do about it.
