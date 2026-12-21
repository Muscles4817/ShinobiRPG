---
paths:
  - "src/content/*.ts"
  - "src/content/packs/index.ts"
  - "src/content/packs/*/index.ts"
  - "scripts/check-release.mjs"
---

# Content and packs

Rules for every pack. Area rules (people, jobs, techniques, foes…) load with their own files.

## Decisions (their numbers are kept)

7. **Content is data, validated by tests.** Unique ids, resolvable references, reachable
   activities and sane numbers are checked for every pack in `content.test.ts`, so a typo fails
   CI rather than crashing on a phone.

### Content packs

- A pack is `src/content/packs/<id>/index.ts` exporting a `ContentPack`; register it in
  `src/content/packs/index.ts`. Validation runs on it automatically.
- Fan packs (names we don't own) go in the conditional branch of the registry, so
  `VITE_EXCLUDE_FAN_PACKS=true` tree-shakes them out. CI's `check:release` fails if fan names
  leak into a release build; add a marker for each new fan pack to `scripts/check-release.mjs`.
  Build a fan pack's object inside a `/*#__PURE__*/` IIFE and mark content helpers called at
  module level `/*#__NO_SIDE_EFFECTS__*/`; otherwise array spreads and calls keep its data alive.
  Name a fan pack's jobs in its arcs by literal id, not `JOB.id`: a property read survives
  tree-shaking and keeps the job's text in the release build.
- Generated additions to people's kits and to the shelves (`content/kitAdditions.ts`) are laid
  over a pack's people and locations rather than written into them: the fan pack's canon kits
  and fill (`packs/naruto/canonKits/`), the original pack's lantern techniques and fill
  (`packs/original/kits/`, `techniques/lantern/`). How they were made is in `prototypes/`.
- Content is typed TypeScript for now (type-checked, validated, zero runtime cost). If packs
  ever need to be authored outside the codebase or loaded at runtime (mods, downloads), move
  them to JSON with a runtime schema at the same `ContentPack` boundary — nothing else changes.

## Recipes

- **Add content:** add entries to the pack's arrays _and_ offer them at a place (training at a
  training place, food at a stall, missions at a mission hall). Run `npm test` — validation
  catches broken references and anything no place offers.
- **Add a content pack:** copy `packs/original/`, change ids/names, register it. Keep every
  pack complete; packs don't inherit from each other.
