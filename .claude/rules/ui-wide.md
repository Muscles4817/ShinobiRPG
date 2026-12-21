---
paths:
  - "src/ui/layout/**"
  - "src/ui/styles/wide*.css"
  - "src/ui/**/Wide*.tsx"
  - "src/ui/**/*Desk*.tsx"
  - "src/ui/fight/**"
  - "src/ui/screens/scenes/**"
  - "src/ui/screens/menu/**"
  - "src/game/views/sceneBeside.ts"
  - "src/game/views/overlay.ts"
  - "src/game/views/missionSoFar.ts"
---

# Desktop leads: the wide window

Continues "Desktop leads" from `.claude/rules/ui.md`.

Sheets (a person, your companion, a notice, the stove, the fight guide) open as a drawer from the
right over a `SheetBackdrop`, and Esc or a tap outside closes them. Keys on desktop go through
`useKeys` (`ui/layout/`, which leaves fields, modifiers and a focused control alone), and keys reach
only what is on top: every sheet and card laid over the page (a `SheetBackdrop`, a report, the day's
sheet, versus's fighter picker) is a `KeyLayer` (`layout/KeyLayer.tsx`), a stack in which only the
top-most open layer is live, so every key under it, its Esc included, is suspended wherever it is
drawn; a new sheet takes one and nothing else. Which game card is laid over play is the game's to
say (`overlayOnScreen`: a report, or the day's sheet, waiting on a fight's or trip's last moments).
A story scene keeps its frame at every width (`SceneBox`), so crossing the breakpoint never remounts
it. Number keys take a scene's choices (`useChoiceKeys`, with a `KeyHint`) and Enter the primary
one, and a fight's watch screen plays on Space, steps on the arrows and skips on S. What the watch
screen stages follows the log, never a press (`useWatching`: lines are staged once they exist, so a
step still out on its worker can't skip its round, and while it is out the stage and the card table
offer nothing to press), and a beat flashes and sounds from its own data (`healthMoves`, the first
beat against everyone as the beats began) and only going on, never stepping back. Pointing at
something on desktop previews it in the panel beside it (`useHoverPreview`: a Jutsu card in the
detail panel, a fighter's read on the plan screen, and in its place a card's technique as the Jutsu
tab reads it: `fightTechnique` through `CombatOption.techniqueId`, shown by `JutsuDetail`); a click
still picks. Scenes still take the whole screen; the ones in `WIDE_SCENES` (`layout/sceneLayout.ts`:
the mission, the journey and the fight's plan and watch screens) set their panes side by side
(`wide-scenes.css`), and what only the desktop shows beside a scene is a view model too
(`missionSoFar`). Every other scene is a story scene: one wider reading column, its `.choices` bar
numbered by CSS and pressed by `ChoiceBarKeys`, so a new scene with a choice bar gets both without
code, and beside it the panel of what the scene is about (`sceneBeside`, a view model: the job, the
person you face, or you; drawn by `SceneSide`). A new scene kind takes a case in `sceneBeside`. The
title menu sits outside the app frame and has its own arrangement (`WideMenu`, styled in
`wide-menu.css` under `.main-menu.wide`): a game's title screen, a list of choices (arrows move the
mark, Enter or a number takes it) beside a panel telling the one marked, with your save card
(`saveSummary`: your portrait, rank, place and day) under Continue. Versus setup on a desk
(`VersusDesk`) fills the window: the bout, the roster and a profile, each scrolling on its own; the
profile follows the pointer through the roster and is never empty, and Enter fights. The academy
file on a desk (`CreationScreen`, `FileRail`, `wide-creation.css`) sets a lacquer rail beside the
page: the student as they stand (face, standing, fighting grade, report card, techniques chosen) and
the file's pages, any turned already open to go back to; the page lays its options out in a grid,
and Enter turns it, Esc goes back. Techniques are slips on paper there (`TechniqueCard slip`), never
the deck's tall cards. The editor on a desk fills the window too: the roster, then the fighter's
stats and their techniques side by side (stacked below 1300px), the cards short as on a profile. The
Record on a desk keeps its header in view, lists the journal's days beside the feed (the day being
read marked, a click going to it; below 1300px the feed has the column) and sets the field book's
entries two across. Bonds on a roomy desk (`useRoomyDesk`, 1300px and up, beside `useWideScreen`)
sets everyone in a list you can search by name beside the page of whoever is picked (`PersonPage`,
the drawer's page), which follows the pointer; narrower desks keep the cards and the drawer.
