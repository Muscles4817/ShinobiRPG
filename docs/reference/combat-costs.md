# Combat: breath, chakra and holds

Moved word for word from decision 16 of the old `CLAUDE.md` (the rules part is in `.claude/rules/combat-costs.md`). Each section keeps the decision's order.

## Style, chains and the tank

A trained fighter's strike is their **style** (`plan/repertoire.ts`): a repertoire of body moves in
the art they strike in (taijutsu bare-handed, kenjutsu forms with a weapon in hand; as many as their
grade in it holds; the player's chosen on the Jutsu tab, `techniques.repertoire`, else their best),
one slot in a default plan, and when it plays it becomes the move that suits the moment by feel (the
art with wits): the hardest for a novice, what beats a seen defence for a better feel, a change-up
before a foe who reads the fight has it read; a choice, never a roll. Untrained bodies keep the
plain blow or cut. A strike may open a **chain** (`rules/chains.ts`, `plan/chaining.ts`): two body
moves of one art from grade C in it, three from A, thrown in one turn, each only while the last
landed (it hurt, dazed or pinned them, and no Counter hurt its thrower) and only if it reaches where
the last left the fight (a knock to mid needs a move that reaches or rushes in); the setups are what
the fight already does (a daze leaves them open, a pin hard to slip). The player builds theirs on
the Jutsu tab (`techniques.chains`, checked by `chainProblem` before they are kept); otherwise they
are built from the moves known. A full tank doubles every 10 points of reserves (`maxChakra`,
`systems/vitals`), so deep wells dwarf ordinary ones.

## Chakra, Gather, holds and healing

Chakra ebbs and flows (`rules/chakra.ts`): each exchange gives back a little, a little more for each
doubling of the tank (never a share of it, `REGEN_PER_DOUBLING`). **Gather** (`rules/gather.ts`,
`plan/gather.ts`) is an action that spends the turn drawing back a fifth of the fighter's chakra and
a share of their breath, and leaves them open until their next turn (they slip far less, and only a
Guard of the ready defences comes up); a foe whose attacks are out of reach of what it has left
gathers on instinct (`plan/resting.ts`), seldom up close when it reads the fight. Holds are fought,
not waited out (`rules/escape.ts`, `plan/struggle.ts`): a pin keeps its `grip` (how strongly it was
cast, what breaks it), the held struggle against it at the end of each exchange, and a teammate may
spend their turn pulling them free (the player's teammates always; otherwise a mind that reads the
fight). A `channelled` pin keeps its caster's turns and hands on it, is far harder to break while
they hold it (a teammate goes for the caster instead), and breaks when they are hurt or dazed,
freeing its target of it and its seal (`plan/holding.ts`). Healing is ninjutsu with chakra control;
chakra control breaks illusions and shortens confusion (`rules/conditions.ts`).
