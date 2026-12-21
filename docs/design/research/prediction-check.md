# The prediction check: the first run

A decision bench from `docs/design/combat-ai-plan.md` Part 12, "forward model drift": what a
thinking fighter's look ahead expected of the next two exchanges, against what then happened in
the real fight.

How it is measured, without touching the planner (`src/test/bench/prediction.ts`):

- A watched bout is fought with both fighters thinking, and every state between exchanges is kept.
- For every decision, the state it was made from is rebuilt: the fight after the exchange just
  fought, with the intents and held plans as they stood before anyone announced again
  (`engine.ts`: `foresee` runs on that state).
- The planner's own exported search (`planFor`) runs on it again with the seeds and budget the
  fight gave it (`think.ts`), and its forward model (`forwardFrom`) replays the chosen plan on the
  same seeds, one exchange and two exchanges on. The mean over those seeds is what the look
  expected.
- A rebuilt look counts only if it chose the card the fight saw announced. If this file ever
  rebuilds the decision wrongly, the match rate falls and the check fails, rather than reporting a
  gap that means nothing.
- Both fighters are sharp (intellect A), whose read of the other's attributes has no blur, so the
  gap is the forward model's alone.

Reproduce: `npm run test:thinking -- --silent=false src/test/bench/prediction.test.ts`
(`VITE_PREDICTION_SEEDS`, 1 by default). Nothing of it runs in the pipeline.

## The run

- Every build of the 22-member matrix cast at chūnin against the next three in the cast, one seed:
  66 bouts, so each build fights three times as the player and three times as the foe.
- 2,276 decisions were followed by two real exchanges; every one of them rebuilt to the card the
  fight saw (100%).

Shares of a whole bar, real minus expected:

| Whose, when                  | Health bias | Health mean gap | The look's own spread | Chakra bias | Chakra mean gap |
| ---------------------------- | ----------- | --------------- | --------------------- | ----------- | --------------- |
| Its own, after one exchange  | +0.001      | 0.050           | 0.032                 | +0.002      | 0.009           |
| The other's, after one       | +0.021      | 0.046           | 0.032                 | −0.010      | 0.055           |
| Its own, after two exchanges | +0.018      | 0.086           | 0.059                 | +0.020      | 0.049           |
| The other's, after two       | +0.054      | 0.093           | 0.063                 | +0.004      | 0.067           |

"The look's own spread" is how far its seeds sat from their own mean: the dice it already knows
about. A real outcome is one more throw of the same dice, so a well-made model's mean gap should
sit a little above its spread (about a tenth to a third above, for the two to eight seeds a look
uses).

## What it says

**One exchange ahead, the model is close.** Its own health it gets right on average (bias +0.001)
and its chakra almost exactly. The gap, a twentieth of a bar, is about one and a half times its
own spread: mostly the dice, a little more.

**It is optimistic about what it does to the other, and more so further out.** After one exchange
the other fighter ends about 2% of a bar healthier than the look expected, after two about 5%. Its
own hurt after two exchanges is slightly overestimated too (+0.018). The search scores plans by
this, so it leans towards plans that look like they wound more than they do.

**Two causes the code shows, not yet separated:**

1. **The other thinker's move is the one it announced last time.** A fighter's look is made before
   anyone has announced for the coming exchange, and the forward model plays the others' intents as
   they stand, which are the cards they played in the exchange just fought (`forward.ts` steers
   only the planner's own card). Against a thinking fighter, the first simulated exchange assumes
   the other repeats its last move. This only arises when both sides think (a watched bout); a foe
   facing a player who plans plays against the player's real plan instead.
2. **Past the first exchange, everyone in the look plays by instinct.** `forward.ts` rolls the next
   intents with `rollIntents`, the instinct rule, while in the fight a thinking fighter answers by
   thinking. A thinking opponent defends and escapes better than the instinct copy the look plays
   against, which fits the other ending healthier than expected after two exchanges.

Splitting these (count how often the other's next card differs from its last, and score the gap
with and without) needs a second pass of this bench; it is cheap to add if the main line wants it.

## Read this as a baseline

Today the forward model sees the true loadout and the true announced card, so this gap is the
model's own error (the dice, the stale intent, instinct standing in for thought), not belief
error. Once fair information lands (Part 8: the look plays the other as its beliefs say), the same
check measures how far a fighter's beliefs are from the truth on top of this. Run it again then;
the difference from these numbers is the price of fair information.
