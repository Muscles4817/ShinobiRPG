---
paths:
  - "src/systems/techniques/**"
  - "src/systems/combat/rules/verbs/**"
  - "src/systems/combat/rules/tags/**"
  - "src/content/**/techniques/**"
  - "src/content/**/*Techniques.ts"
  - "src/content/techniqueSources.ts"
  - "src/content/shelves.ts"
  - "src/content/validateTags.ts"
  - "src/content/validateTechniques.ts"
  - "src/content/validateLadders.ts"
  - "src/systems/combat/engines/plan/{jutsu,lingering,climbing,fitting,combo,cast,learned}*.ts"
  - "src/game/views/techniqueSheet.ts"
---

# Techniques: tags, verbs and sources

The recipe "Add a technique" appears twice in the old CLAUDE.md; both are kept, in their old order.

## Recipes

- **Say how a technique works:** its **tags** (`systems/techniques/tags.ts`,
  `docs/design/technique-tags.md`: delivery, shape, needs of the target, lands as, catches,
  answered by, execution) are read from what it has by `tagsOf` (`systems/combat/rules/tags/`).
  **Delivery is declared, never read from words** (`docs/design/delivery-tags-plan.md`): only
  structure settles it (`settledDelivery`: summons or clones only, body; a field; a spin, burst;
  self verbs, self; a kenjutsu technique, weapon), so every other technique writes
  `tags: { delivery: [...] }`, chosen by the definitions in `tags.ts` from how it reaches, and
  validation fails one that doesn't say (`readingOf(t).sure`) or writes a way its art may not
  (`offersDelivery`, `systems/techniques/deliveryArts.ts`, the forge's choices too: never a weapon,
  a field or the user alone, which only structure gives; an illusion only through the eyes, the
  ears or the senses, or as bodies; eye contact only for an illusion; grapple and charge only
  taijutsu and ninjutsu). A
  technique no one validates (a riposte built in the engine, an old made one) falls back to its
  art's guess, unsure. Write the other axes only where the reading is wrong, each axis given
  replacing it. Ask `tagsOf`, never read `tags` directly. Only a sure `thrown` on a body art makes
  thrown steel (`isThrownSteel`, `rules/throws.ts`). The engine reads them: a target that doesn't fit
  a move's needs is never aimed at and is told why (`rules/tags/fits.ts`, `plan/fitting.ts`), a
  point strike does less to a big body and a whole-body move more (`catchScale`), a `recovery`
  rests a technique (`plan/recovery.ts`), `follows` asks the target held by its user, and holds
  are told in the words of how they reach (`plan/lingering.ts`, `plan/takingHold.ts`). A summon
  that is `pooled` (Pain's Paths) spends its caller's chakra (`plan/pooled.ts`). Where a written
  delivery's words seem to say otherwise is listed by `prototypes/technique-tags/` (a hint for a
  person to look at, never read by the game); `validateTags.ts` checks every technique.
- **Add a technique:** give it a `rank` (E–S, the letters of ability grades): anyone may learn
  it, and rank sets the time: above the learner's grade in its discipline it is studied at half
  pace for each rank of the gap (`studyPace`) and arrives unstable until their grade catches up;
  only real prerequisites lock it (`learnBlocker`). Physical needs (nature, reserves, control grade) go in `needs`. Starters must be rank E.
  Write how it reaches (`tags.delivery`) unless its verbs or a blade art settle it (validated;
  "Say how a technique works" above). Its shape in a fight: `reach` (bands, when not its art's usual reach, or for a blade art the
  weapon's; ask `reachIn` with the fighter),
  `accuracy` (sure, steady, wild: a multiplier on slipping it, and wild hits harder; `slipChance`
  in `rules/defence.ts`), `needsTarget: 'open'` for a finisher that waits for a dazed or held
  foe (`plan/finishers.ts`) and a damage effect's `hits` (a flurry: the power split over 2–5 blows,
  each dodged alone; a Guard or Counter meets only the first). An `area` effect has a `size` (small,
  wide, vast; `rules/verbs/area.ts`): a wide one is hard to slip, beats a plain Guard (only a
  swap or a wall escapes it) and throws the fight apart to mid; a vast one can't be outrun,
  throws it to far and leaves dust that blinds both sides (`plan/blast.ts`). Keep vast rare. The academy's technique sheet
  (`views/techniqueSheet.ts`) reads all of it, so what the player is told is what the fight does.
- **Add a technique verb:** a technique's `effects` is a list of verbs applied in order
  (`systems/techniques/effects.ts`). A new verb goes in `VERBS` with its scaling profile
  (which user stats drive it, which target stats resist it) in `rules/verbs/profiles.ts`;
  Plan & Watch applies it in `engines/plan/jutsu.ts`. An empower may open a step of a
  **ladder** (`opens`, `systems/techniques/ladders.ts`: the Eight Gates), climbing at most
  `LADDER_REACH` steps past the one open and holding until the body gives out; a technique may
  need a step open (`needsOpen`). Each step's lift, the chakra surge, its band and when it is
  worth opening live in `rules/verbs/ladders.ts`, judged on what the fight has shown
  (`plan/climbing.ts`: taijutsu first, a band at a time, from the kit: openings take no plan
  slot, and only a step the body could hold a couple of exchanges); its price is its **toll**
  (`rules/verbs/tolls.ts`: breath, then health, each exchange; spent stamina, speed and strength
  once it shuts, and past the seventh a collapse), never the technique's own health price
  (validated); validation checks every needed step can be climbed to
  by the pack and by each arsenal that holds it. Shelved engines read a technique
  through `primaryEffect`. Verbs that leave something behind (knock, pin, drain, afflict:
  burn, bleed, poison; counter, a readied riposte) keep their rules in
  `rules/verbs/lingering.ts` and their play in `engines/plan/lingering.ts`, which wears them
  down at the end of each exchange.
- **Add a technique:** give it a source (validated): the academy (rank E–D), a library (its open
  shelves keep standard techniques to C, for genin once their sensei signs the permit at a
  lesson, `game/permits.ts`; B is the restricted stacks, chūnin only; A is the sealed archive,
  jōnin only), a teacher's `teaches` (clan techniques only from clan members), or a mission's
  scroll reward. A person's `arsenal` is not a source.
- **Add a school technique:** a fighting style (Lantern Wind, River Draw…) is techniques with
  the same `school`, taught by that school's teachers (`teaches`), never shelved. Standard
  techniques (no `school`, no `clan`) go on the academy rack (E–D) and the library (C open
  shelves, B restricted, A sealed), so every art has plain moves at every grade before any style.
- **Add a combination technique:** two `TechniqueDef`s whose `combo.partnerTechniqueId` name
  each other (validated); offer them at the academy. A teammate knows the half in their
  specialty, and a half plays only beside someone on your side who knows the other.
