---
paths:
  - "src/game/edits/**"
  - "src/game/finder/**"
  - "src/ui/screens/editor/**"
  - "src/ui/components/finder/**"
---

# The editor

## Decisions (their numbers are kept)

34. **The editor lays changes over a pack** (`docs/design/editor-plan.md`, `game/edits/`). An
    edit is a sparse override (`ContentEdits`: fighters by roster id, only the stats and the
    technique list that differ), never a copy, so what is left alone follows the pack. Edits
    are kept on the device (a third `SaveStore`, read defensively by `readEditBook`) and laid
    over the pack by `withEdits` when a context is built (`contextForPack(packId, edits)`).
    Versus uses them at once; a new game copies its pack's edits into `GameState.edits` and is
    rebuilt from that copy on load, so a game keeps the world it began with. Each change is
    kept only while it differs from the pack (`editStat`, `editTechniques`), and a fighter or
    the whole pack goes back as written by dropping its entry (`resetFighter`, `NO_EDITS`). The
    editor only keeps out what would break a fight: it refuses an empty technique list and
    doesn't offer another clan's techniques or a summons without a contract.
    **Techniques made in it** (`game/edits/made/`) are new content beside the overrides
    (`ContentEdits.techniques`, ids `made-…`): a draft whose verbs' fields are declared once
    (`VERB_FIELDS`) for the form, the checker and the reader of untrusted data alike; never a
    written chakra cost (a fight charges what it does); asked how it reaches where its verbs
    don't settle it, from the ways its art may write (`made/delivery.ts`; keeping needs one, while
    one made before the forge asked still loads, fights by its art's guess and is flagged to be
    set); read in the forge as a fight will read
    it (`forgeView`), and given to fighters on the Fighters page, where any technique's card
    opens its page read in that fighter's hands (`editorTechniquePage`). One marked taught
    (`ContentEdits.taught`, `made/shelving.ts`) goes on the home village's shelf for its rank
    (academy E–D, library C–A, never S), so a new game can learn it.
    Its technique finder (`browseTechniques`, `game/finder/`) filters by art, rank, element and
    **kind** (`techniqueKinds`: blade arts, nin-taijutsu, projectiles, power-ups and gates,
    clones…, read from what a technique does, never tagged, so a new one needs no code), each
    facet counting what the others leave, a page at a time. The Jutsu deck uses the same finder
    (`ui/components/finder/`) once it holds enough cards to need it, its art still the coloured
    chips.

## Recipes

- **Make something editable:** add its override to `ContentEdits` (`game/edits/state.ts`), read
  it back defensively in `editsFrom` (`book.ts`), lay it over the pack in `withEdits`
  (`apply.ts`), keep it only while it differs from the pack (`edit.ts`), give it a view in
  `view.ts` and a page in `ui/screens/editor/`. A shape a save can't read needs a migration,
  since saves keep their copy.
