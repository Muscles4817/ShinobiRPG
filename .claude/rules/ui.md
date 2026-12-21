---
paths:
  - "src/ui/**"
  - "src/game/views/**"
---

# The UI

The arrangement on a wide window is in `.claude/rules/ui-wide.md`; drawings in `.claude/rules/ui-art.md`.

### UI design rules (the "Village Hub" design)

- **Navigation has three layers.** The dock (里 Here · 旅 Travel · 術 Jutsu · 縁 Bonds · 忍 Shinobi · 記 Record)
  is always present except in scenes. _Here_ is the current location's village screen, whose
  place cards open place pages. Scenes (missions, fights) take over the whole screen and
  return to where you were.

- **Desktop leads; the phone is a second arrangement, not a second game.** New screens are designed
  for a wide window first, then arranged for the phone, and both offer the same actions. On a wide
  window (`useWideScreen`, `ui/layout/`, the one place the breakpoint lives) `.app.wide` lays out a
  side rail (the dock and the village's places, number keys for tabs), the main column and the you
  panel (vitals, the time, what waits on you, on every tab). It arranges the same screens and offers
  the same actions as the phone; its styles live in `styles/wide.css` (place pages, whose lists
  spread into grids, in `wide-places.css`; the other tabs in `wide-tabs.css`), every rule under
  `.app.wide` or `.wide-main`, so the phone layout never changes with it. To set parts of a screen
  side by side, wrap them in a `Pane` (`ui/layout/Pane.tsx`): `display: contents` on a phone, a
  column on desktop.

- **Each page is designed for its job**, not built from one generic list: training is a drill
  board, the market is stalls with price tags, home is your room with tappable objects, the
  mission hall is a notice board, the academy is a scroll rack. New place kinds get their own
  presentation.
- **Every village looks different**: backdrop + sky by time slot (`.sky[data-slot][data-land]`).
- **Feedback lands near the thumb**: the ticker above the dock, the choice bar in scenes, and
  report cards for milestones (fight result, mission debrief, defeat).
- **Story text never contains numbers.** Numbers go in chips: green gain, amber cost, red harm.
- **Discipline colours are fixed**: taijutsu ember, ninjutsu blue, genjutsu violet, kenjutsu
  steel, fūinjutsu ink-gold, spirit teal.
  Techniques are always shown as the same card (`TechniqueCard`), in the deck and in fights.
- **Disabled things say why**, and when possible what fixes it ("Needs 30 energy. Nap or eat first.").
- **Locked content folds away** (sealed notices, "Coming up" scrolls, coming-soon destinations)
  with what unlocks it.
- **Materials, not app chrome.** The look is a lantern-lit village at night: paper (notices,
  records, slips), lacquer and wood (panels, the dock), ink (stamps, seals). Surfaces carry the
  washi grain (`--grain`, `--grain-ink`); corners are near-square (`--radius`). Status marks are
  ink stamps (`.badge`, `.place-badge`), never filled pills. Colour marks meaning (a discipline,
  a gain, a cost), never decoration: no gradient fills on cards or tiles.
- **Avoid the generic-template look.** No small uppercase letter-spaced labels (labels are
  sentence case; a section label is a serif heading), no " · "-joined meta lines (write a
  phrase), no coloured left-edge bars on cards, no emoji. Check new screens by screenshot on a
  wide window and at 390px, not just by tests.
- **Fight scenes have their own look**, brighter and bolder than the rest of the game but made
  of the same materials: `docs/design/fight-screen-plan.md` sets it, and lists the few rules above
  that fight scenes bend. Everything else here still holds in them.
- **Tokens only**: colours, fonts and radii come from `ui/theme/tokens.css`. Icons and scenery
  are inline SVG in `ui/art/` (offline, no image files). Tap targets ≥ 40px. Motion is subtle
  and always disabled under `prefers-reduced-motion`. Night is the default theme.
