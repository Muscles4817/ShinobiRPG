# Puppets

Moved word for word from decision 16 of the old `CLAUDE.md` (the rules part is in `.claude/rules/retinues.md`). Each section keeps the decision's order.

## Puppets in a fight

**Puppets** are called like summons (`PersonArsenal.puppets`, `game/puppets.ts`) but **driven**
(`rules/puppets.ts`, `plan/puppets.ts`): the frame brings its body and how far it was built to go in
each art (blades, seals fitted for a little ninjutsu or genjutsu, a human puppet's art kept from
life), and its master the rest: each art and its speed only as far as their chakra control works the
threads, and their mind. Control sets how many puppets are up at once (`threadsHeld`), and while any
are, the master's hands make no hand signs but the scrolls and the threads. A master dazed, pinned,
sealed or hit for a quarter of their health leaves their puppets slack (no turn, no defence);
insects that land on a puppet climb its threads to its master; eyes that see everything see the
threads too, and a hit they land on a puppet cuts them (it hangs slack, and its master spends a turn
from the next exchange casting fresh ones, moving it again only the exchange after); a slack puppet
holds no line, so the back row behind it is open; a puppet has no mind for an illusion; a `worn`
puppet (a shell) takes the blows aimed at its master while it stands, though an area or an illusion
still reaches them.

## Your puppets

**Your puppets** (`systems/puppets`, `GameState.puppetry`, `game/puppetry/`): learning a technique
that unseals one of the pack's puppets gives you that puppet (`notePuppetsLearned`, a happening);
each rides into mission fights as whole as it is and a broken one stays home (`withYourPuppets`);
each comes home as whole as it ended the fight (`CombatOutcome.summonHealth`), beaten is broken,
never lost; and it is mended at your bench at home (`mendPuppet`), a share a session for materials,
more by your **craft**, a skill of its own that grows with the work. Puppets are also **built** at
that bench (`game/puppetry/bench.ts`, `systems/puppets/build.ts`): a frame your craft can manage,
its slots filled with mechanisms (each a technique the puppet fights with) and lots of a material
bought by the lot where a shop's `materialIds` sells it (`content/shared/puppetry.ts`, the same in
every pack), then days of work, one session a day; what comes out is as good as the hands and the
wood together (`builtValue`: your craft reaches only so far past itself, each material only so far,
the frame no further than it was designed), it gets its own generated unsealing card
(`game/puppetry/built.ts`), and it may be rebuilt for half the materials and days, and named. A slot
may hold a **fitted seal** in place of a mechanism (`game/puppetry/seals.ts`: a ninjutsu or genjutsu
technique of yours, asking your fūinjutsu at its rank and going in the puppet a grade below it,
`sealCap`). A puppet-maker's **workshop** (a place's `puppetBench`, `game/puppetry/workshop.ts`,
never in a home village) mends twice as fast and builds a frame a craft grade past yours. You keep
`KEEP_LIMIT` puppets, more in a home with the room (`HomeDef.puppets`, `puppetRoom`).
