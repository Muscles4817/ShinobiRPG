# Combat: hits, defence and conditions

Moved word for word from decision 16 of the old `CLAUDE.md` (the rules part is in `.claude/rules/combat-hits.md`). Each section keeps the decision's order.

## Set-ups

**Set-ups** (`docs/design/defence-plan.md` 4.3): a `lethal` technique (a lightning blade) on a
target who can't see its user (hidden) or can't move (dazed or held) goes through a guard and hits
to kill (`rules/lethal.ts`, `LETHAL_SCALE`); held, it can't be slipped, and unseen it is slipped far
less often (`UNSEEN_SLIP`); a hold cast from hiding is shaken off less often (`HIDDEN_HOLD_RESIST`);
and a mind that reads the fight, with a conceal, a hold and a killing blow in its kit, fights a
match by hide, hold, finish from the kit, no slot (`plan/setups.ts`).

## Size, damage, avoiding, counters and committed defence

A body may be bred bigger (**size**, `rules/size.ts`: `ClanDef.size`, `EnemyDef.size` →
`CombatantSetup.size`; small, human, large, huge): more health (scaled by the engine and reported
back on the human scale, `plan/sizing.ts`) and toughness, slipping less, and a weight that helps a
step in and shrugs off more of a hold-off's hit. An empower may `grow` its user for as long as it
holds (Expansion), and a huge body's fists reach mid. Damage comes from the **gap** between attacker
power and defender defence (`rules/damage.ts`: a ratio of ratings, narrow variance), so equals trade
the same blows at every grade and each grade of difference is decisive. **Whether an attack
reaches** is one avoid roll for every attack, technique or plain blow (`rules/avoidance.ts`,
`plan/avoid.ts`, `docs/design/hittability-plan.md`): a read (eyes and wits against the attacker's
speed and skill; hand signs give a technique away more than a fist), the defender's avoid rating
against how fast it arrives (speed with perception; a genjutsu is noticed, willpower with
perception), a stance (anyone slips some, a ready Dodge many more), accuracy and an area's size
(wide hard to get clear of, vast impossible). **Counters are slotted** (`rules/counters.ts`,
`plan/counter.ts`): an action that spends the turn waiting for one kind of attack, read from its
tags (`rules/tags/approach.ts`): a blow or grab up close bare-handed, a blade with a blade in hand,
thrown steel, eyes to look away from. The first such attack is read (eyes and wits against speed and
skill, a committed attack easier): cleanly, it is stopped and answered (harder for a committed
attack); late, turned aside; wrong, it lands and they are `exposed`, no defence up until their next
turn. A technique meets it as it is used (`plan/techniqueCounters.ts`), whole. A mind that reads the
fight waits to counter only what its read of a foe's cues is sure of, and only something worth a
turn (`plan/counterRead.ts`). Riposte techniques (the `counter` verb) stay their own. **Defence can
be committed to** (`rules/commitment.ts`, `plan/commitment.ts`): Evade and Brace are actions,
slotted like any other and paid in breath, that spend the turn on not being hit and hold until the
fighter's next turn: Evade adds a large stance to every avoid roll and lifts its ceiling
(`EVADE_MAX`), Brace guards every physical blow far harder (`BRACE_LETS`, a flurry's later blows
too; a break goes through it) and makes a pin, daze or knock take hold less often. They stack on the
ready defence; breath is the clock, so a turtle loses to an equal, slowly
(`src/test/bench/defenceBench.test.ts`). An evader's **read** decides where Evade goes
(`evadeFocus`): a clear read saves it for the attack that would take `DANGER_SHARE` of their health
and lets ordinary blows meet the ready defence, a blind one spreads it thin over everything.
**Pace** (`rules/pace.ts`): a body's attack (a blow, a taijutsu or kenjutsu technique) from someone
far faster than the defender's avoid rating outpaces them, from `OUTPACE_FROM` times it, and past
`OUTPACE_FULL` nothing slips it; only a swap escapes. A foe who reads the fight and is far
outclassed takes cover some turns on instinct (`plan/shelter.ts`). Facing a **killer** (a gate open,
or a killing blow announced, whose blow could end them), a mind that reads the fight plays for time
unless it would fell the killer first (`plan/survival.ts`): a hold on them, Evade or a step back
while it keeps their pace, else a Brace that would hold; a set-up comes first, the player's own plan
stays theirs (the plan screen names who could end them), and a Brace or an Evade shows as plainly as
a defence kept (`seenDefence`). A hit that lands is not yet a hold: each condition rolls against its
verb's resist (a pin against what breaks a hold of its art: strength, chakra control or willpower; a
daze against poise; a seal against chakra control; `conditionResist`). Then guard and counter
(taijutsu, strength) in `rules/defence.ts`: everyone guards against physical attacks, a blow meeting
toughness or, where it is better, a blend with hand-to-hand guard (`physicalDefence` in
`rules/damage.ts`), and a ready Guard catches much more; toughness is stamina (plus `armoured` kit),
and toughness and will both blend in the fighter's best art (`SKILL_DEFENCE_SHARE`: skill defends,
so specialists of a grade don't one-shot each other).

## Dazes

A daze costs the target their next turn and leaves them open (no dodge, a finisher target, though a
Guard still works); afterwards they are steady for an exchange (`canDaze`), so dazes can't be
chained.

## Illusions

**An illusion is a contest of control** (Part 13c): its caster lands it with genjutsu and chakra
control, and its target fights it with will and their own control (`ILLUSION_CONTROL_SHARE` in
`rules/verbs/use.ts`, `avoidRating`); a target **braced** for one (they have seen this foe cast one,
they Brace, or they keep a Dispel to hand) shakes it off far more often, by their control against
the art (`plan/braced.ts`); a lasting illusion (a confusion, a binding) is **kept up**, costing its
caster `UPKEEP_SHARE` of the technique each exchange until they can't pay or fall, and a body of a
shared mind caught in one is shaken loose by another of the mind as the exchange ends
(`plan/illusions.ts`).

## Hand signs up close

**Up close, hand signs can be broken**: a technique that needs them (read from its art and rank,
`signsOf`) is a contest against an able foe within reach, lost seals coming apart
(`plan/closeQuarters.ts`, flags on the fighter from `plan/trialShape.ts`; an able crowder is one up,
steady, free, not going still and seeing them, `canCrowd`). For a mind that reads the fight,
`cardWorth` counts only the share of a cast its seals would survive (`crowdShare`, the caster's
reckoning of `castShare`), so its plans, announcements and planner see the risk, and a crowder who
broke its seals is reckoned likelier to again, by a bounded margin (`crowdedOut`, `feltCrowding`).
Wary of a crowder, such a mind plays the best of the cards it slotted at that distance (its plan,
not the whole kit) by worth after each one's own risk (a heal at what it mends; any other non-attack
lasts, and counts `LASTING`, twice, the best other card slotted there) and steps back only when the
room is worth more (`plan/crowding.ts`).
