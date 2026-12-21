# Combat: reading the fight and choosing

Moved word for word from decision 16 of the old `CLAUDE.md` (the rules part is in `.claude/rules/combat-minds.md`). Each section keeps the decision's order.

## Reads, adapting, teams and targets

Fighters **read** each other (`reads.ts`: defences seen per distance, attacks by style, public to
opponents); foes put it to use (`adapt.ts`): an attack that `beats` your seen defence comes first, a
blow that walks into a seen Counter is held back, and between rounds, after enough attacks
(`adaptsAfter`), a foe keeps the defence that best meets what you throw, by the table of what meets
each style blended with how each defence it kept has fared (`rethink.ts`, `noteFared`: the share of
each attack's harm the defence that reacted stopped, written where it is decided, the table
calibrated by the records so an untried defence isn't favoured, and a change only for one clearly
better, `CHANGE_MARGIN`); a spin is its own kind of defence, worth only what its chakra pays for.
Foes fight as a **team** when one of them reads a fight in the moment (`plan/foeTeam.ts`): stances
like your teammates' (the sturdiest front-row foe covers the frailest back-row one, back-row casters
with holds support, the rest press) and a `foeMark` on whoever on your side would fall soonest. A
technique leaned on is read: past its first uses, a foe who reads the fight reads it more easily
each time, and a mind that reads the fight reaches less for one played turns running and changes up
a slotted attack against such a foe (`rules/familiarity.ts`). Left to their judgement, foes and
teammates go for whoever is most worth it (`plan/targeting.ts`: the harm they do over the hits
they'd take to fall), and a mind that reads the fight keeps chakra for its finisher
(`plan/pacing.ts`: the best-worth wounding card it can still cast, never a reserve more than its
tank can hold beside the card, so no art is locked out for good; a decision held back names the
finisher and the reserve).

## Telegraphs, cues and your fighter's reads

Perception at least a foe's names the technique they telegraph. Beside the telegraph, in shadow
until it takes its place, is your **read from cues** (`plan/mind/cues/`, `CombatantView.cueRead`):
what a readied card gives off (body, hands, chakra, stillness, eyes, its form), what you see of it
(your perception against the foe's concealment, by hash), and what you make of it, a kind of move
with how sure you are, a technique named only when its form was seen and known to you, and an
unfamiliar one described by what was clearly seen. The player's fighter **reads** the fight as they
live it: as it opens (`plan/fighterReads.ts`: a blade in hand, armour, a big body, a foe off their
footing, and for sharper eyes who is quicker or hits harder) and after each round
(`plan/roundReads.ts`: a foe caught unready and hurt, the worse of it going to you, a foe winded or
running dry, a habit of theirs or one of yours they have read); perception sets how many and how
surely they are said, intellect how much a round tells, and each is a `readLine` the plan screen
lists as what you noticed (`views/noticed.ts`).
