# Companions

Moved word for word from decision 16 of the old `CLAUDE.md` (the rules part is in `.claude/rules/retinues.md`). Each section keeps the decision's order.

## Your companion

The player may have a **companion** (`systems/companions`, `game/companions/`): a bonded creature of
a `CompanionKindDef` (temperament bred, stray or wild: how fast it bonds and how late it takes
orders), born to a clan (`ClanDef.companion`), a stray won over in the village (`befriendStray`,
drawn from the seed and day), a wild one tracked over days in a wild place of its biome
(`trackWild`, `game/companions/wild.ts`; perception raises the odds), a kennel's pup
(`VetFields.pups`, `takePup`: a gift to a close friend of the vet) or an animal a job rescues
(`reward.companionKindId`: it waits at the vet until you take it; one companion at a time, so a vet
also rehomes yours, `rehomeCompanion`). **Its body grows with time, its skills with training**
(`systems/companions/growth.ts`, `game/companions/body.ts`): a kind's `body` is an adult strength,
speed, stamina and perception and the days a pup takes to grow into them; each animal's genes roll
that body (a kennel line never below its kind, a stray rougher), each day grows it (half when
hungry, not at all starving), and nothing passes its ceiling (a dog is never as strong as a bear).
Strength, speed and stamina are never drilled; skills are, by the handler rule (`trainCompanion`:
how you handle it, not your own grades). It arrives as old as its way of coming (`ARRIVES_AT`: a
kennel or rescued pup small, a stray or wild one grown); a pup is too young to fight and stays home.
Its light routine is caught up each morning like peers', it fights beside you in every mission fight
(never a spar: those are one against one), and takes stance and then card orders only as the bond
opens them (`ordersOpen`); the bond grows from a game, a proper meal and the day's first training,
and drifts on scraps alone. **The bond opens its arts** (`game/companions/arts.ts`): a kind's
`techniques` open at bond stages (`shared/beastTechniques.ts`: kinds' own, never learned by people),
the deeper ones (`handler`) only once a clinic's handler teaches them (`VetFields.handling`,
`handlerTeach`); one is half of a combination with the academy's Pincer Strike; and at close friends
it takes a crew job's checks in its kind's `roles` when its nose is best (`checkHand`). Handlers
drill it better than you (`handlerSession`, their `quality` over yours), and handling lore bought
far from home (`companionLore`, a gear place's `loreIds`) makes your own sessions count more.

## Caring for a companion

A companion is cared for (`systems/companions/care.ts`, `game/companions/`): a meal a day (scraps,
its kind's `diet`, a favourite found by feeding), a game by its tastes, training together as its
teacher at a training ground; hunger weakens it and a starved stray leaves; its health carries
between fights (`CombatOutcome.allies`), and knocked down it is laid up until mended, sooner at a
`vet` place or with medicine.
