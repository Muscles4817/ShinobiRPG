# Delivery tags: declared, not read from words

How a technique reaches its target (its **delivery**: strike, thrown, breath, from-ground,
eye-contact, sound…, `systems/techniques/tags.ts`) drives a lot of the fight. It decides:

- counters (`rules/tags/approach.ts`, `plan/techniqueCounters.ts`) and answers (`answeredBy`);
- hand signs, and so whether close quarters can break the cast;
- catches and landings, which choose the needs of the target;
- thrown steel (`rules/throws.ts`), and so damage and aim;
- how the cast is told (`plan/castVoice.ts`) and how its cues read.

## The problem

Delivery is worked out by `readDelivery` (`rules/tags/delivery.ts`), trying four sources in turn:

1. **Verbs:** summon or clone only, field, spin, self verbs. This is structural and right.
2. **Art:** kenjutsu is a weapon. Also structural.
3. **Words:** fourteen regexes run over the name and description, then filtered by art (`fits`).
4. **Art and reach:** a guess, marked `sure: false`.

A person may write `tags.delivery` on a `TechniqueDef`, and that overrides the reading.

Measured on `main` (6836f92e) across both packs, after kit additions:

|                                                                | naruto | original | total |
| -------------------------------------------------------------- | ------ | -------- | ----- |
| techniques                                                     | 801    | 411      | 1212  |
| delivery written by hand                                       | 120    | 48       | 168   |
| of those, where the reader without the tag says something else | 102    | 44       | 146   |
| unwritten, decided by the word pass                            | 168    | 67       | 235   |
| unwritten, guessed from the art (`sure: false`)                | 199    | 103      | 302   |

Stage 5 (#368) wrote 122 of the 168 tags, and only to fix body arts the words misread. The
comments on them show the reader's habits: "ground" 18, "shadow" 14, "ring" 11, "eyes"/"look" 12,
"breath" 7, "sand" 6, "wood" 5, "string"/"chain"/"thread" 10, "around them" 4. The 235 word reads
on ninjutsu, fūinjutsu and genjutsu have never been looked at. Some are right (Earth Spikes,
from-ground) and some are wrong (Banquet of Lightning reads from-ground because its bolts "cut
through the ground"). The 302 guesses include ones that are plainly wrong (Reaper Death Seal read
as thrown).

The structural causes:

- **Behaviour from words.** CLAUDE.md's structural rules say behaviour comes from declared data,
  never from names or words. Delivery breaks that for about 45% of the techniques: the 235 read
  from words plus the 302 guessed.
- **Silent failure.** Rewording a description can change how a technique fights, and no test
  says so unless a golden happens to cover it. New content and made techniques inherit the
  reader's habits.
- **Patching by hand doesn't converge.** Every hand tag is a one-off patch over a systematic
  misreading. The reader stays as wrong as it was, so the next technique that says "shadow" is
  misread again. That is the second-time-a-bug-appears rule.

## The plan

Make delivery declared data wherever structure can't settle it, and take words out of the
fight. Reviewed before work began; the review's findings are folded in below.

### Structural, written, or a runtime fallback

`readDelivery` keeps only what structure settles for certain:

- the verbs: summon or clone only → body, field, a spin → burst, self verbs → self;
- kenjutsu → weapon.

Those readings are `sure`. Genjutsu → senses and a plain taijutsu blow → strike are **not**
structural: they are defaults, and calling them structure would hide a sound genjutsu (Hollow
Hoot) or a taijutsu grapple again. So every genjutsu and taijutsu technique gets a written
delivery too.

Anything else unwritten still gets the art guess (`byArt`) at runtime, with `sure: false`. The
engine reads tags of techniques that are never validated: a riposte, a hold in `escape.ts`, the
forge's preview, an old made technique. Validation is then one line, `readingOf(t).sure`, for
every technique in both packs, the shared lists and the kit additions.

Techniques the game makes itself are already structural. A built puppet's unsealing card is a
summon. Foe kits, nature kits, kit additions, fitted seals and the sensei pool only map roles to
existing pack techniques. The one source of new techniques outside content is the forge.

### The order of work (each step a commit or a few)

1. **Split the content files that would pass 300 code lines** once each technique gains a line:
   - `original/techniques/elementVariants.ts`;
   - `naruto/techniques/canon/naruto.ts`;
   - `naruto/clanTechniques.ts`;
   - `original/techniques/ninjutsu.ts`;
   - `original/techniques/taijutsu.ts`;
   - any others the pin would push over.

   No behaviour change.

2. **Settle the body arts guessed as thrown.** An unwritten plain taijutsu with no close reach is
   guessed `thrown` with `sure: false`, so it is not thrown steel today. Pinning it would make it
   thrown steel, so these are settled first, by hand (a body, not steel), on their own, with the
   golden and bench diffs explained.
3. **Pin.** With the old reader still in place, a script writes today's reading onto every
   unwritten technique that isn't structural, merging into any partial `tags` object already
   there. A test for that commit checks, over every technique, that the written delivery and
   `isThrownSteel` both match the old reading. Goldens, benches and matrix must be byte-identical.
4. **The structural reader.** Words leave `systems/combat`. `readDelivery` is structure, else
   the art fallback marked unsure. Validation checks `readingOf(t).sure`. The art-plausibility
   check from the old `fits` stays as validation (eye contact only for genjutsu; grapple and
   charge only for taijutsu and ninjutsu) and as the filter for the forge's choices. Only the
   `WORDS` table moves to `prototypes/technique-tags/`, as a suggester. `deliveryReadings.test.ts`
   is replaced by these checks. Still byte-identical, because everything is written.
5. **The forge.**
   - `TechniqueDraft` gets `delivery: Delivery | null`, beside `discipline`, not in `VERB_FIELDS`.
   - `draftFrom` reads `raw.tags?.delivery`, checked against the list. `madeTechnique` writes
     `tags.delivery`.
   - Only the form's save check requires one where structure doesn't settle it. The loader
     (`madeFrom`, the edit book, saves) accepts null, so a technique made before this is never
     dropped. It fights by the art fallback and the forge flags it to be set.
   - The forge offers the deliveries that suit the art, each with a label in plain words.
   - Old made techniques move from the word reading to the art fallback. That is accepted and
     said so.
6. **Settle.**
   - Go through the pinned values by art and pack against their descriptions, and correct the
     wrong ones (the 146 hand tags' comments become pointless and go).
   - Small commits, each listing what changed.
   - Then regenerate the goldens and matrix, reading every diff and explaining each move.
   - Expect `burn` answers to move with any change to or from `from-ground`.
7. **Docs.** CLAUDE.md's "Say how a technique works" and "Add a technique" recipes, decision
   34's forge, and `docs/design/technique-tags.md`.

## What doesn't change

- The other tag axes: shape, needs, lands, catches, answeredBy, execution. They are read from
  verbs and the lead delivery, so they get sounder for free. `landing.ts` still reads words in
  three places: the `spread` shape (`landing.ts:34`), the `blast` landing (`:23`, `:82`, which
  feeds the loud tell and `catches: 'whole'`) and the `burn` answer (`:139-142`). Those are a
  follow-up with the same treatment, not part of this change.
- The thrown-steel rule, counters, hand signs and the rest of the engine.

## Checks

- Validation: every technique's delivery is `sure`, meaning structural or written, and fits its art.
- Pin commit: written delivery and `isThrownSteel` equal the old reading for every technique;
  goldens, benches and matrix unchanged.
- Settle commits: goldens and matrix regenerated, each move explained in the PR.
- Forge: a new made technique without a delivery is refused where structure doesn't settle it;
  an old one without one loads, fights by the art fallback and is flagged.
- `npm run check`, and `check:release`, since the original pack's content changes.
