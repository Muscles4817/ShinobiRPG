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

| | naruto | original | total |
| --- | --- | --- | --- |
| techniques | 801 | 411 | 1212 |
| delivery written by hand | 120 | 48 | 168 |
| of those, where the reader without the tag says something else | 102 | 44 | 146 |
| unwritten, decided by the word pass | 168 | 67 | 235 |
| unwritten, guessed from the art (`sure: false`) | 199 | 103 | 302 |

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
fight.

### 1. One structural reading

`readDelivery` keeps only what a technique's structure says for certain:

- the verbs as today: summon or clone → body, field, spin → burst, self verbs → self;
- kenjutsu → weapon;
- a plain taijutsu blow → strike (not moulded, no element, reaching close);
- genjutsu → senses. This is the art default every genjutsu already gets unless words said eye
  contact or sound. Writing `eye-contact` or `sound` is the declared exception.

Everything else has **no reading**: it must be written.

### 2. Validation requires it

`validateTags.ts` fails any technique whose delivery is neither structural nor written. This
covers both packs, the shared lists (bestiary arts, beast techniques, dust techniques, puppetry
parts) and the kit additions (canon kits, lantern techniques). Generated techniques set their
delivery in their generator: the sensei pool, built puppets' unsealing cards, fitted seals,
foreign-shinobi `NatureKit`s and the bestiary `FoeKit` roles.

### 3. Write the missing deliveries, in two steps that review apart

- **3a. Pin.** A script writes today's reading onto every technique that needs one, so nothing
  moves. The 235 word reads and 302 guesses become written values exactly as they read now. All
  benches, goldens and matrix numbers must be unchanged; this proves the move from words to
  data changed no behaviour.
- **3b. Settle.** Go through the pinned values by art. Correct the ones that are wrong against
  the description, and the 146 existing hand tags whose comments are now pointless. Small
  commits, by art and pack, each listing what changed. Then regenerate the goldens and matrix,
  reading every diff and explaining each move.

### 4. Words leave the fight

The `WORDS` table and `fits` move out of `systems/combat` into the review prototype
(`prototypes/technique-tags/`). There they only *suggest* a delivery for a person writing a new
technique. Its REVIEW.md lists any technique whose written delivery disagrees with what the
words suggest, for a human to glance at. It is never a test, and never runtime.
`readingOf(...).sure` becomes "structural or written", which is now always true for valid
content. The thrown-steel rule stays as it is: written `thrown`, a body art, no element.

### 5. Techniques made in the editor

The forge's draft gets a delivery field among the verbs' declared fields (`VERB_FIELDS`, or
beside them). It is required when structure doesn't settle it, and is offered as a choice with
a plain-words label for each delivery. A made technique saved before this has no delivery: read
it as the art default (ninjutsu or fūinjutsu thrown when it doesn't reach close, else strike or
touch) and flag it in the forge for the person to set. The editor store is read defensively, so
this needs no migration. Saves keep `GameState.edits`, so the same reading must apply on load.

### 6. Documentation

Update CLAUDE.md's "Say how a technique works" and "Add a technique" recipes, and
`docs/design/technique-tags.md`: delivery is written unless structural, and the words only
suggest.

## What doesn't change

- The other tag axes: shape, needs, lands, catches, answeredBy, execution. They are read from
  verbs and the delivery, which is now always declared or structural, so they get sounder for
  free. Their own word use, if any (for example `landing.ts`), is out of scope; it is listed
  here for a later pass if it exists.
- The thrown-steel rule, counters, hand signs and the rest of the engine.

## Checks

- Validation: every technique has a structural or written delivery. A unit test checks that the
  structural reader never answers for a technique that isn't structural.
- Step 3a: an equality test over every technique (written delivery == old reading) for that
  commit only, plus unchanged goldens, benches and matrix.
- Step 3b: goldens and matrix regenerated and each move explained in the PR.
- Forge: a made technique without a delivery is refused when its structure doesn't settle it,
  and an old one loads with the art default and a flag.
- `npm run check`, and `check:release` because the original pack's content changes.
