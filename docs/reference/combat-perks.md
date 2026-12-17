# Combat: bloodline perks, veils and footing

Moved word for word from decision 16 of the old `CLAUDE.md` (the rules part is in `.claude/rules/combat-perks.md`). Each section keeps the decision's order.

## Bloodline perks and veils

Bloodlines reach combat as perks, for you and anyone born to the clan alike (`insight`, which reads
foes: every card they hold, and a Search that mostly finds the hidden, `INSIGHT_SEARCH`, never a
certainty; only eyes that see everything see the hidden outright, `seesTheHidden`; an awakened
bloodline's `kekkeiGenkai.perks` add `foresight`, which slips, counters and sees techniques coming
more often and adapts between rounds as a foe does, and `mimicry`, which copies a technique watched
into the kit and plan, and `all-seeing`, eyes that see everything at once but nothing ahead: no
illusion takes hold of them, no clone fools them, their seals and drains close the chakra points
more surely, and they have one blind spot a sharp foe finds after a few rounds, where no ready
defence rises: `rules/eyes.ts`, `plan/blindSpot.ts`, `plan/mimicry.ts`). Eyes that see it coming
(`foresight`) slip more than anyone else can (`SEEING_AVOID_MAX`), read every attack clearly for
Evade, keep up with a faster body a little longer (`SEEING_PACE`) and see through illusions most of
all. Perks may be **veiled** (`CombatantSetup.veiled`, `PersonArsenal.veiled`: a transplanted eye
under a headband, `rules/veil.ts`, `plan/veil.ts`): no use until uncovered, a moment's work as a
turn begins (no turn spent, no slot), against a match, an illusionist or a fight turning, and paid
in chakra every exchange (`EYE_UPKEEP`) until it closes again.

## Footing

Walking on water or trees reaches a fight as a perk (`game/footing.ts`: what you've mastered, chūnin
and up, deadly foes).
