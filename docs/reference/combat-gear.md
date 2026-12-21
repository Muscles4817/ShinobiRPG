# Combat: gear, weapons and preparation

Moved word for word from decisions 18 and 16 of the old `CLAUDE.md` (the rules part is in `.claude/rules/combat-gear.md`).

## Decision 18, continued: reach, hit types, weapon classes and mastery

A blade art's attack reaches as far as the weapon held, the same reach as its plain cut
(`rules/reach.ts`, `reachIn`: a sword up close, a spear or a chain at mid too), unless it names its
own (a leap, a dash, a cut run on past the tip, thrown steel), which replaces the weapon's, never
adds to it; a blade's guard or parry is ready at any distance; ask `reachIn` with the fighter, and
`reachOf` only where there is none (a sheet, the finder). Every hit has a **hit type**
(`rules/hits.ts`: blunt, cut, pierce, raw chakra, an element, or mind, which nothing stops; a
weapon's from its class, else read from the attack's kind), and armour meets each type its own way
(`LEVEL_RULES`: a light vest stops small thrown steel, plate turns blades and conducts lightning);
**cast armour** is the `shroud` verb (`rules/shrouds.ts`, `plan/shrouds.ts`: lightning, sand, earth
or chakra, laid over anything worn, paid in chakra each exchange; lightning quickens and yields to
wind, sand wears away by its integrity, earth splits under lightning). A weapon has a **class**
(`WEAPON_CLASSES`: light blade, sword, greatsword, polearm, fan, chain, staff, blunt, knuckles,
throwing, senbon; its shape for the rules is `shapeOf`), and each class handles its own way
(`rules/weaponClasses.ts`: weight, speed in the hand, the guard it gives, and reach: a polearm or
chain strikes at mid as well, `strikeReach`); several `blades` in hand strike as a flurry a Guard or
Counter meets once (`bladesOf`); a weapon may be a focus too (`boosts`). The weapon art is kenjutsu
at the weapon's **mastery** (`rules/mastery.ts`, `CombatGear.mastery`: a weapon never held lets half
the art through), so a master of shuriken can be ordinary with a sword; throws are the weapon art
aimed by perception. Yours is `character.weaponMastery` (`game/weaponMastery.ts`: the academy's
kunai and tantō at graduation, then each drill that `practises` a hand and each fight carried into
closes part of the gap; read in words, never numbers; a save without it is at home with all); an
authored fighter's is `PersonArsenal.weaponMastery`. Gear has ranks D–A: shops sell D and C, B to
chūnin; A and `unique` named weapons are never sold.

## Preparation

**Preparation** happens before the fight: fight tools (`ToolDef`, sold by the piece at `gear`
places' `toolIds`, kept in `inventory.tools`; a graduate starts with the pack's `startingTools`)
ride in as `CombatantSetup.items`; what they do lives once in `rules/items.ts`, every engine offers
them, and `CombatOutcome.items` writes back what's left (`afterPouch`). A mission notice shows only
the threat until you buy the client's report (`buyIntel`, `board.intel`), which names every foe and
their tricks.
