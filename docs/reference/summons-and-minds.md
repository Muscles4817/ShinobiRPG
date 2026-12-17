# Summons, contracts and shared minds

Moved word for word from decision 16 of the old `CLAUDE.md` (the rules part is in `.claude/rules/retinues.md`). Each section keeps the decision's order.

## Summons and contracts

**Summons** are called bodies (`CombatantSetup.calls`, the `summon` verb naming a call;
`engines/plan/summons.ts`): they join their caller's front row mid-fight with a plan of their own
(`summonPlans.ts`), the caller pays any blood price and chakra upkeep every exchange, and they go
home unpaid, beaten or when the caller falls (`CombatOutcome.summons`); one hurt to `BROKEN_SHARE`
goes before it falls and won't answer again that fight, and a caller who reads the fight sends one
home hurt first (`SAVED_SHARE`) or lets the smallest go to spare chakra (`UPKEEP_HORIZON`). A call
that is `present` (Pain's Paths, `SummonDef.present`) already stands beside its caller as the fight
begins, placed as a summoning places it, with no turn spent (`plan/present.ts`). A kit that calls
more than one summon fights **by summoning** (`plan/calling.ts`): calls take no plan slot; against
anyone strong the whole style at once, otherwise only what the fight shows they need (read as a
ladder's step is, `climbReasons`): the biggest body when outmatched or hurt, else the cheapest that
answers; a killer's answer (a set-up, or playing for time) comes before any call, and a mind that
reads the fight goes still only where the stillness would hold (`plan/stillness.ts`: each foe's
worst attack on a still body), hiding first or fighting on where it wouldn't. A `mount` covers its
caller and carries a still rider clear (`plan/riding.ts`); `perch` summons (the sage toads) land on
the caller's shoulders, not the field (`plan/perching.ts`). **Sage Mode** is the `sage` ladder: an
empower that is `still` is meditated into (a turn open, as if gathering; it opens as the next turn
begins unless a real hurt broke it, `plan/meditation.ts`), costs the body nothing and runs out
(`ladderHolds`) unless perched toads renew it; a technique may `needsCalls` (summons out). Authored
fighters call summons through `arsenal.summons`. The player holds one **contract** at a time
(`systems/contracts`, `GameState.contract`, a pack's `ContractDef`s), signed through a job
(`reward.contractId`) or a teacher (`TeacherProfile.contract`, `signContract`); summons answer from
the standing stage they ask, if you carry their offering, and ride into mission fights
(`game/contracts/summons.ts`); how they fare moves your standing with the clan, as does an offering
it likes left at home once a day (`makeOffering`, `game/contracts/keeping.ts`). Breaking a contract
(`breakContract`) frees you to sign another, and its clan never takes you back
(`GameState.brokenContracts`). Foes summon too (`EnemyDef.summons`, from a contract of the pack,
with a `tell` read like a retinue's: `summonsSeen`). Nothing is locked by rank: the price is the
lock.

## Shared minds

**Shared minds** (`mindContract.ts`, `rules/minds.ts`, `plan/sharedMind.ts`, `plan/oneMind.ts`):
fighters of one side with the same `CombatantSetup.mind` (or a call that is `shared`, of its
caller's mind) think with the sharpest of them, aim at their side's mark as one, and watch each
other's backs (nothing strikes one unseen while another of the mind stands in sight). A mind's
`source` stands off the field in the back row, hidden and harder to find than its illusions
(`SOURCE_DISTANCE`): only a Search, a sense or eyes that see everything find it (a Dispel doesn't),
it takes no turns, its fall takes every body down, and with every body down it gives up. A fighter
with the `raises` perk brings a body of its mind that fell this exchange back up at the end of it
(`RAISED_SHARE`, for `RAISE_COST_SHARE` of its chakra, a glimpse of a hidden raiser), unless a seal
was on the body as it fell. A body of its caller's mind never goes home hurt, and a summoner calls
such bodies at once against anyone strong (`plan/calling.ts`): a contract's `SummonDef.shared` (the
fan pack's Reanimation, a contract only Orochimaru keeps), or a foe who `drives` its retinue from
off the field (`EnemyDef.drives`: the source of its retinue's mind, `enemyParty`; the original
pack's mask-keeper).
