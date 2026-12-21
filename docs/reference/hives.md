# Hives

Moved word for word from decision 16 of the old `CLAUDE.md` (the rules part is in `.claude/rules/retinues.md`). Each section keeps the decision's order.

## Hives

A **hive** is a pool, not a body (`CombatantSetup.swarm`, `swarmContract.ts`: a strain's qualities
graded 1 to 5 (speed, bite, toughness, brood, size, senses), its species' gifts 1 to 3 (chakra
drain, camouflage, glow, blinding, venom) and what it fears, a count and a cap; each read once in
`rules/swarms.ts`, `engines/plan/swarm.ts`): techniques with a `swarmCost` spend insects (a fighter
without a hive pays chakra alone), a swarm technique that reaches a foe leaves insects settled on
them that draw their chakra into the host and keep them from hiding until they drop off or a feared
element burns them off, areas and feared elements kill insects in the host's hive (and foes and
teammates reckon that in when they pick an attack and a target, `plan/worth.ts`,
`plan/targeting.ts`), a hive helps its host find the hidden, and `CombatOutcome.swarm` reports how
many came home. Your hive is kept between fights (`systems/hives`, `GameState.hive`, `game/hives/`):
a child of a clan with a `hive` (`ClanDef.hive`, a pack's `StrainDef`s) is born with one, giving it
a quarter, half or most of their chakra for good (`hiveShare` on the creation draft); the share
comes off max chakra wherever chakra is reckoned (`chakraBody`, `ChakraBody.chakraGiven` in
`systems/vitals`) and sets how many insects the body keeps; what came home from a fight is what the
hive holds, and each day it breeds back (fast at home, slow away, slower hungry). People of a hive
clan fight with a full one. Hives are **crossbred** (`systems/hives/crossing.ts`,
`game/hives/breeding.ts`): a host searches a wild place for its biome's insects (`seekInsects`, a
pack's wild `StrainDef`s), keeps them in jars at home, studies a jar until it is understood
(`studyJar`) and crosses it in (`crossJar`). The brood hatches days later by luck drawn from the
seed and day: its stability (kinship of the parents and how many crosses deep they are) decides how
far qualities stray, whether gifts pass, and whether it fails or throws back. Bred strains are kept
on the hive (`Hive.bred`) as `StrainSheet`s beside the pack's, and the host names them
(`nameStrain`). A body born outside a hive clan can take one later through the clan's **rite**
(`ClanHive.rite`, `game/hives/rite.ts`, known rites in `GameState.rites`): lent by the clan's
archive (`CompoundFields.keepsRite`) to a jōnin its head trusts, found on a job (`reward.hiveRite`)
or taught by someone of the clan (`PersonDef.hiveRite`); taken at home (`takeHive`) at the same
three shares, with a first brood that breeds up and days abed (a `rite` injury).
