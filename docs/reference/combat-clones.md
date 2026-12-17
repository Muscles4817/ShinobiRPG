# Combat: clones

Moved word for word from decision 16 of the old `CLAUDE.md` (the rules part is in `.claude/rules/combat-perks.md`). Each section keeps the decision's order.

## Clone kinds and shadow clones

Clones come in **kinds** (`rules/verbs/cloneKinds.ts`: illusion, water, wind, earth, lightning,
fire, shadow; named on the clone effect or following the technique's element), each with its blow,
its upkeep paid every exchange (`plan/cloneUpkeep.ts`: clones the maker can't pay for fade) and its
trick: earth may stand a hit and rebuilds, lightning shocks a blow that bursts it up close, wind
screens a charge best, fire feeds itself. **Shadow clones** are fighters (`rules/shadowClones.ts`,
`plan/shadows.ts`): a technique that only makes solid clones of no element costs its maker a tenth
of their tank for each body (`SHADOW_BODY_SHARE`), then splits what is left evenly with them, and
each comes in on the maker's side with the maker's body and kit, its own turn and a plan of its own,
popping at the first hit that lands and going with its maker if the maker falls; a few stand at once
(`SHADOW_BODIES_MAX`), the rest a crowd of decoys, and an attack aimed at the maker may go into a
clone instead (`misleadChance`: more clones, sharper eyes, insight). A shadow clone thinks with its
maker's mind, so one mind's illusion takes a target once an exchange: another of its bodies casting
at a target it has already sunk an illusion into adds nothing (`plan/oneNightmare.ts`). A technique
that wounds as it makes clones (a clone body blow) keeps them as decoys. Without one, they step home
only when nothing slotted does anything there, else throw a plain blow (never slotted).
