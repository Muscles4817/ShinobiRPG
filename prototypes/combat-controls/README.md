# Who plans this round: the three levels, in the fight screen's look

Gate 3 of `docs/design/combat-ai-plan.md` (Part 13): feel-test the three control levels of Part 9
as clickable screens at 1440 and 390, before any engine work. Open `index.html` in a browser (no
build, no network). It is a static page: the draft is a hand-written table standing in for the
planner, and the round is a fixed sketch.

The earlier prototype (`prototypes/controls/`) settled how the levels hand over to each other, and
the switch has since been built. This one puts the three levels on the approved fight screen
(`docs/design/fight-screen-plan.md`) and adds what Part 2b changes: each drafted slot's reason
names the contest that tipped it (ground, control, knowledge, resources, state, threats, the
fight's purpose), "How you fight" is a standing preference the draft reads, and the fight's
purpose comes from the job (here, bring her in alive).

## What to try

1. **Plan, then edit** (where it opens): read the drafted slots' reasons. Press slot 2 and pick
   Binding Ward: it is stamped yours, and the slots the mind changed to fit around it are marked
   re-drafted. Hand it back.
2. **Orders**: your edit is now a pin, worded as an order. Pick another order and watch the draft
   under "What the mind will play" bend; forbid a card with "Never use".
3. **Your list**: every slot is yours, the reasons turn into forecasts, and there is one
   suggestion. Empty a slot and press "Ask for a plan": only the empty slot is filled. Go back up
   to Orders: the list comes across as one pin, with "Hand the list back".
4. **How you fight** (top right): change your pace or your chakra and watch the drafted slots
   and their reasons change; slots you set stay.
5. **Fight the round**, then **Stop and re-plan**: the call opens on the level you were on, with
   your order and pins kept, and the draft answers the new situation (she is out of sight).
6. Do it all again at phone width (about 390px).

## What it informs

- Whether a reason that names a contest ("Ground: hits her from out of her swarm's reach") is
  what a player wants beside a drafted slot, or too much (the planner's explanation, Part 2b
  point 4, would be built to give exactly this).
- Whether "How you fight" belongs on the plan screen at every level, and whether pace, risk and
  chakra are the right three.
- The open question from Part 9: does a mid-round call open on the level you were on?
- Whether the three levels still read as one plan on a phone, at the fight screen's sizes.
