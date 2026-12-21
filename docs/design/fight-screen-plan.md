# The fight screens

Status: approved by MJ on 21 December 2026. Built as stage 5 of `engagement-groups-plan.md`, in
the same unattended session, after groups exist (the scene draws them).

MJ dislikes how the plan and watch screens look now: text-led, small, little sense of a fight
happening somewhere. This plan gives them a new look, chosen from a round of mockups (the "in
between" direction: the game's own materials, brighter and bolder).

## The reference

`docs/design/fight-screen/` holds the approved mockups, each as a page and a picture, at phone
width (390px) and on a desktop (1440 by 900, the `desktop-` files):

- `plan.html` / `plan.png`: planning a round.
- `watch.html` / `watch.png`: watching it play.
- `incoming.html` / `incoming.png`: the stop when something comes at you.
- `desktop-plan`, `desktop-watch`, `desktop-incoming`: the same three on a wide window.

Copy the look and the arrangement, not the sample content. The names (Haru, Rin, the Bandit Chief,
Kiln Spark, Forge Cut), the kanji on the tiles, the numbers and the forest at dusk are
placeholders. The pictures were rendered without the web fonts; the pages name the game's own
fonts, which the game already bundles.

## The look

**Kept from the game's own rules** (`.claude/rules/ui.md`): its two fonts (`--font-story`,
`--font-ui`), near-square corners (`--radius`), washi grain on surfaces, story text on paper slips,
statuses as ink stamps (`.badge`), sentence-case phrases rather than "·"-joined lines, numbers only
in chips, and fighters as wooden name tags carrying their seal kanji (`game/people/seal.ts`).

**Brighter than the rest of the game, in fight scenes only:**

| Use                    | Colour    | Use                      | Colour                |
| ---------------------- | --------- | ------------------------ | --------------------- |
| Ground                 | `#14182b` | Your side                | `#ffb347`             |
| Panels                 | `#1e2440` | Foes                     | `#e5484d`             |
| Raised panels, buttons | `#262d50` | Health                   | `#7be38f`             |
| Panel lines            | `#3a4170` | Chakra, and chakra costs | `#4cc9f0`             |
| Text                   | `#fff4e6` | Breath, and breath costs | `#5eead4`             |
| Quiet text             | `#c9c2d8` | Your tiles / foes' tiles | `#ffd9a0` / `#ffbcbf` |

Plan rows take a brighter line per kind: ninjutsu `#5aa9ff`, kenjutsu `#b8d4ff`, moving `#5fd4c4`,
defence `#ffd23f`; the other disciplines keep their hue from `tokens.css`, brightened to match.
A cost is written in the colour of what it spends (chakra costs in the chakra colour, breath costs
in the breath colour), so it matches the meter it comes out of.

Put these in tokens scoped to the fight scene's root (for example `--fight-*` set on the combat
scene), never by changing the global tokens: the rest of the game looks exactly as it does now.

**The parts:**

- **The scene** sits at the top, large: sky, hills, ground and lanterns from the scenery kit
  (`ui/art/scenery/`), lit warmly. It is the backdrop of the place the fight happens, by land and
  time slot (`.sky[data-slot][data-land]`), never one fixed forest, so a desert fight looks like
  the desert. Big beats get a banner in the story font with a soft glow ("Held off").
- **Fighters** are name tags tinted by side, with a side-coloured border, a soft glow and a name
  plate in the side's colour. Groups are drawn as `engagement-groups-plan.md` stage 5 says
  (the locked ring, distance stamps under foes from the fighter picked, the few lines that matter).
- **Your read** is a paper slip: the read in the story font, a stamp for how sure you are, and a
  coloured bar splitting what the foe may do, with the odds written under it in chips' colours.
- **The plan** is a list of wide rows, one per slot: the slot's number and a line in its kind's
  colour, the technique's name and a phrase, its cost on the right in its resource's colour, and
  the discipline's kanji faint behind. Dark fill, no wash of colour.
- **Vitals** are panels with thick meters, always grouped by side: under a "Your side" heading
  in your colour and a "Their side" heading in the foes' colour (two columns on a phone, rows on
  a desktop plan screen). Each panel starts with a small tile of that fighter's seal kanji in their
  side's colours, the same tile as in the scene, and is bordered in the side's colour; whoever is
  acting or picked glows. Which team someone is on must never be left to the reader.
- **The main button** is lantern gold with a pressed edge.

## Exceptions to `ui.md`, for fight scenes only

- The brighter palette above, through scoped tokens.
- Glows on fighters and the main button.
- The plan list shows techniques as wide rows, not the 2:3 card. Build the row as a variant of
  `TechniqueCard` so techniques still come from one component; the 2:3 card stays everywhere
  else, the deck included.

Everything else in `ui.md` holds: wide window first, tap targets of 40px and up, motion off under
`prefers-reduced-motion`, offline fonts, no numbers in story text, no gradient fills on cards (the
scene is scenery, and the read's bar is a meter).

## The three screens

**Planning** (`plan.html`), top to bottom: the round and a phrase for the place; the scene, with
"Distances from" naming the fighter picked; one line saying what matters this round; your vitals
and the foe you face; your read on that foe; your plan at your distance (`PlanSlots`); what you do
if hit, the ready defence per distance (`readiness.ts`), the one at your distance stamped Ready;
who plans (`WhoPlans`, all its options kept); and Fight the round. The scene replaces the
formation strip and the range strip (`Formation`, `RangeStrip`); their information moves into it.

**Watching** (`watch.html`): the round and the beat; the acting order as small side-coloured tags,
done ones struck through; the scene, with the one acting lit and a banner for the big beat; the
narration on a paper slip, with its harm and costs in chips and a "why it worked" line; vitals
for everyone in view; Pause, Faster and Skip, keeping the existing "stops when something comes at
you" setting (`WatchControls`, `usePlayback`).

**Incoming** (`incoming.html`) is the existing stop when a blow comes at you (`stopForYou` in
`usePlayback`): a banner, the scene showing the attack, your read of it on paper, and your ready
defence at that distance with its chance. **Build only that, with Carry on.** The mockup lists four
responses to choose from, but the round is already resolved when the watch stops, and your ready
defence answers on its own (`react.ts`). Choosing a response mid-round would be a new combat
system; it is parked and needs MJ's say-so.

**On a wide window** follow `.claude/rules/ui-wide.md` and the `desktop-` mockups. Planning: the
scene with everyone's vitals under it on the left; the read (following the pointer), the plan,
the ready defences, who plans and Fight the round on the right. Watching: the order, the scene,
the narration and the controls on the left; the lines told so far and everyone's vitals on the
right. Incoming: the paused scene on the left; the read, what meets it, Carry on and everyone's
vitals on the right. Every control shows its key (1 to 4 for slots, Enter, Space, the arrows, F,
S, Esc, L for the log, ? for the guide), from the keys the watch and plan screens already take.

## Done when

The definition of done in `CLAUDE.md`, plus: the UI smoke tests updated for the new parts, and
each screen checked by screenshot at 390px and on a wide window against the pictures here.

## Next: the design slice

After engagement groups, the next slice is design (MJ, 21 December): review the UI and UX across
the whole app, set a visual language and hierarchy, then apply it. It should settle:

- whether the fight scenes' brighter palette becomes part of that language or is brought back in
  line with it;
- a look in layers: one base for the whole game; shared DNA per kind of place (ninja villages,
  civilian towns and villages, big cities), with each country's ninja village and capital the
  most distinct; and each country's own flair on top.

The fight scene already takes its backdrop from where the fight is, so it will pick up each
place's flair when that exists.
