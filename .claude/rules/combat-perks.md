---
paths:
  - "src/systems/combat/rules/{eyes,veil,elements,shrouds,shadowClones,shield}*.ts"
  - "src/systems/combat/rules/verbs/cloneKinds.ts"
  - "src/systems/combat/engines/plan/{blindSpot,mimicry,veil,clash,shrouds,shadows,clones,cloneUpkeep,decoys,foresight,sight,senses,footing}*.ts"
  - "src/game/footing.ts"
---

# Combat: perks, natures and clones

How they work is in `docs/reference/combat-perks.md` and `docs/reference/combat-clones.md`. Read them before changing these files.

**Decision 16, continued: a nature.**

A **nature** is an affinity, never a shield: it strengthens techniques of its own element, and
elements meet only where techniques meet (`rules/elements.ts`): an elemental wall (a substitution
with an element) holds against an element it overpowers and breaks under one that overpowers it, and
an elemental attack aimed at someone about to throw one back is met in a **clash** (`plan/clash.ts`:
if they see it and are quick enough), the overpowering element carrying through; between even
elements the clearly stronger technique.
