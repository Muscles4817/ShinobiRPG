---
paths:
  - "src/ui/art/**"
  - "src/content/art.ts"
  - "src/game/people/looks.ts"
  - "src/game/people/seal.ts"
  - "src/systems/profile/face.ts"
  - "src/ui/theme/**"
---

# Backdrops, icons and portraits

## Recipes

- **Add a backdrop or icon:** add the id to `BackdropId`/`IconId` in `content/art.ts` and the
  drawing to `ui/art/` (a `Record` keyed by id, so a missing drawing is a type error). A
  backdrop is a scene in `ui/art/scenery/` (400×240, bottom-anchored), built from the kit there
  (ridges, lanterns, townhouses, pines) and painted with the `bd-*` classes, whose inks
  `tokens.css` sets per time slot; glows are gradients, never blur filters. An icon
  (`ui/art/icons/`) is two-tone: its outline is `currentColor`, so it takes the ink of where it
  sits, over fills from the icon palette; discipline signs fill with a tint of that ink. A
  portrait (`ui/art/Portrait.tsx`) is drawn from a `Look` two ways: where there is room, a bust
  in ink on paper (`portrait/InkBust.tsx`: a head turned three-quarters, every line a brush line
  from `brush.ts` that swells and thins, flat shadow, hair in layers); narrower than `INK_FROM`,
  or framed as a face, a lantern shadow (`Shadow.tsx`: their profile cut from black paper), which
  holds up small where a face doesn't. Both are put together from the appearance's `FaceParts`
  (shape, figure, eyes, brows, nose, ears, expression, age, facial hair, a mark) and hair style:
  a new part is a union member in `systems/profile/face.ts` and a drawing in the matching
  `Record` (hair in `Hair.tsx` and the shadow's `HAIR`). A look also carries a **bearing**, read
  from the person and never stored (`personLook`, `playerLook` in `game/people/looks.ts`): what
  they wear for their rank (`Dress`: a jacket, a senior's flak vest, a villager's robe), their
  art, and the character on their wooden name tag (`PersonDef.seal`, a kanji of their name, else
  the first kana read from how it is spelled: `people/seal.ts`). Point lists are written flat
  (`points([x, y, …])`) so a drawing's data stays on a few lines. No blur filters.
