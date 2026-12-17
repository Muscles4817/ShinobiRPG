# Dust

Moved word for word from decision 16 of the old `CLAUDE.md` (the rules part is in `.claude/rules/retinues.md`). Each section keeps the decision's order.

## Dust

**Dust** is a pool its user commands (`CombatantSetup.dust`, `dustContract.ts`: a kind's weight,
hold and draw graded 1 to 5, its gifts (cutting, blinding), its banes and the grounds it is drawn
on; read once in `rules/dust.ts`, `engines/plan/dust.ts`): a technique's `dustCost` spends it and
its `dustDraw` pulls it up first, in full on a ground that holds it; a dust attack arrives at the
dust's own pace (`dustPace`), never its master's skill, so a quick fighter slips it however strong
its master; a little gathers back each exchange where the ground holds it (`regathered`); heavy dust
hits harder but arrives slower and helps a Guard, a firm hold grips pins harder, a bane scatters it,
and `CombatOutcome.dust` reports what is left. Kinds are shared content (`content/shared/dusts.ts`,
`DustDef`). An automatic shield is never dust's: it belongs to where the power came from (a beast, a
spirit), and reaches a fight as the `shield` perk (`rules/shield.ts`, `plan/shield.ts`; an arsenal's
`perks`, a foe's `dust.shield`): dust rises on its own against a hit that would land, after the
ready defence, at a pace heavy dust slows, so a fast enough attacker outruns it; it keeps out what
it holds (a break half), paid in dust, stops a hold, seal or drain whole when it rises, and never
meets an illusion. Your dust is kept between fights (`systems/dusts`, `GameState.dust`,
`game/dust/`): a child of a clan with a `dust` (`ClanDef.dust`) is born with a full store, as much
as their vessel holds (`DustDef.carried`, or the clan's `vessel`; a fighter's `dustVessel`, a foe's
`dust.vessel`), never their chakra; what came back from a fight is what the store holds, and each
day dust the ground gives (sand, ash) gathers back, quickly at home, while dust no ground gives
(iron sand, gold, glass) never comes back on its own: it is made at home for materials and an
afternoon (`makeDust`, `DustDef.making`) or bought by the batch where a smith sells it (`buyDust`, a
gear place's `dustIds`; `game/dust/supply.ts`). People of a dust clan, and versus fighters whose
arsenal names one (`PersonArsenal.dust`), fight with a full store. Outside a dust clan the only way
in is an **S-rank scroll** a job hands over (`reward.dustScroll`, `GameState.dustScrolls`,
`game/dust/scrolls.ts`): read at home a day at a time with chakra control at B, and mastered it
gives a first batch and teaches its kind's techniques (`DustDef.techniqueIds`); a body commands one
kind of dust at a time. Foes carry them too (`EnemyDef.hive`, `dust`: full, with a `tell` read like
a retinue's, `poolsSeen`: a hive in the body `hidden`, a gourd `open`); a read and the client's
report name what they carry and what undoes it (`game/scoutingPools.ts`).
