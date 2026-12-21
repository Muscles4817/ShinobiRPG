---
paths:
  - "src/systems/combat/engines/plan/{gate,distance,groups,pairMoves,stepping,steps,stepContest,stepOdds,zoning,holdOffShot,farGap,blast,blink,leap,screening,closeQuarters,standing,rows,rushing,charging,field,groundPlay,footing}*.ts"
  - "src/systems/combat/rules/{rows,reach,range,zoning,ground,throws}*.ts"
  - "src/systems/combat/groundContract.ts"
---

# Combat: distance, rows, reach and the gate

How it works is in `docs/reference/combat-space.md`. Read it before changing these files.

**Decision 16, continued: who a card can reach.**

**Whether a fighter can use a card on a target** has one answer, the gate (`plan/gate.ts`,
`canTarget`): the means (`meansMissing`: a blade art or a blade counter needs a blade in hand), the
reach in that fighter's hands across that pair's distance (`fitsBand` at `distanceBetween`, with the
kit's and an entry's way in, `attacksFrom`), the line (`canHit`, the rows) and the fit
(`fitsTarget`). Every chooser asks it (a slot's aim, instinct's, the aid to a held friend, the kit's
set-up and hold, a hold-off shot, a cover stepping in, a shadow clone taking the blow), a card is
playable at all when it reaches someone (`reachesAnyone`), and resolution asks again as the card is
played (`turnedBack`): an attack it refuses is told and kept as a `breach`, which the benches hold
to none (`storyCheck.ts`). Ask the gate, never `bandOf` or the rows alone, for whom a card can
reach; `bandOf` is only where a fighter stands for what they slot.
