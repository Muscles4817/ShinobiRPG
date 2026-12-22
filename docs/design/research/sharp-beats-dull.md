# Sharp beats dull: the first run

A decision bench from `docs/design/combat-ai-plan.md` Part 12: the same build and stats, tactical
intelligence A against E. The target is a clear majority for the sharp mind, not a certainty.

Tactical intelligence is intellect (`mind/competence.ts`): it sets a thinking mind's tier
(`mind/planner/ladder.ts`: an A mind scores eight first cards over eight seeds and chains pairs,
an E mind three first cards over two seeds with no chains and a blurred read of the other's
attributes), and outside the planner it also sets slots a distance, reads between rounds, calls
and how sure a judgement is. Intellect also feeds a few rules that are not decisions: reading an
attack to avoid it and spot a counter, searching for someone hidden, a trap's power, the blind
spot. So the same pairing fought by instinct is the control, and what thinking adds is the gap
between the two.

Reproduce: `npm run test:thinking -- --silent=false src/test/bench/sharpDull.test.ts`
(`src/test/bench/sharpDull.ts`; `VITE_SHARP_SEEDS`, 6 by default). The pipeline runs only the
cheap checks: the copies differ only in intellect, and a bout plays the same way twice.

## The run

- Every build of the 22-member matrix cast at chūnin, fought against itself: one copy's intellect
  squarely in A, the other's in E, every other stat the same.
- Six seeds a build, each fought from both sides (sharp as the watched player, then sharp as the
  foe): 264 bouts.
- Each bout fought twice: both minds by instinct, then both thinking ahead.

Overall:

| Minds         | Sharp wins | Dull wins | Neither (stalemate) | Health margin (sharp − dull) |
| ------------- | ---------- | --------- | ------------------- | ---------------------------- |
| Instinct      | 63%        | 37%       | 0                   | +0.120                       |
| Thinking both | 69%        | 26%       | 12                  | +0.192                       |

By build (12 bouts each, so one bout is eight points; read the rows as direction, not size):

| Build       | Sharp wins, instinct | Margin, instinct | Sharp wins, thinking | Dull wins, thinking | Margin, thinking |
| ----------- | -------------------- | ---------------- | -------------------- | ------------------- | ---------------- |
| rusher      | 50%                  | 0.13             | 42%                  | 58%                 | −0.09            |
| powerhouse  | 75%                  | 0.17             | 42%                  | 58%                 | 0.00             |
| versatile   | 33%                  | −0.09            | 75%                  | 25%                 | 0.23             |
| illusionist | 75%                  | 0.23             | 50%                  | 50%                 | 0.12             |
| stalker     | 75%                  | 0.31             | 83%                  | 17%                 | 0.23             |
| mistBlade   | 75%                  | 0.20             | 92%                  | 8%                  | 0.39             |
| areaCaster  | 58%                  | 0.17             | 67%                  | 33%                 | 0.19             |
| sealer      | 92%                  | 0.26             | 83%                  | 17%                 | 0.27             |
| trapper     | 100%                 | 0.66             | 100%                 | 0%                  | 0.67             |
| medic       | 58%                  | 0.06             | 0%                   | 0%                  | 0.26             |
| sensor      | 50%                  | 0.05             | 83%                  | 17%                 | 0.27             |
| cloner      | 25%                  | −0.28            | 25%                  | 75%                 | −0.39            |
| counterer   | 67%                  | 0.13             | 83%                  | 17%                 | 0.16             |
| shrouded    | 75%                  | 0.13             | 67%                  | 33%                 | 0.15             |
| summoner    | 50%                  | 0.05             | 75%                  | 25%                 | 0.29             |
| puppeteer   | 42%                  | −0.18            | 83%                  | 17%                 | 0.38             |
| hive        | 67%                  | 0.03             | 58%                  | 42%                 | −0.01            |
| dust        | 67%                  | 0.06             | 100%                 | 0%                  | 0.24             |
| gates       | 58%                  | 0.05             | 42%                  | 58%                 | −0.07            |
| assassin    | 67%                  | 0.29             | 92%                  | 8%                  | 0.46             |
| foresight   | 58%                  | 0.10             | 92%                  | 8%                  | 0.22             |
| mimic       | 58%                  | 0.10             | 92%                  | 8%                  | 0.22             |

## What it says

**The target is met, narrowly, and most of it is not the search.** Thinking, the sharp copy wins
69% and finishes about a fifth of a health bar ahead. But the same pairing by instinct already
gives the sharp copy 63%: more slots, better reads, and intellect's part in avoiding blows and
spotting counters. What thinking adds on top is about six points of wins and seven hundredths of
health. Over 264 bouts that is about one and a half standard errors: likely real, not yet proven.

**Where thinking helps the sharp mind most** are the kits with something to plan: the puppeteer,
the versatile, the summoner, the sensor, the dust user, the assassin and the mimic and foresight
builds. Their sharp copies win far more thinking than by instinct. A wider search finds what
these kits can do.

**Where the sharp mind does worse thinking than by instinct** are close-range kits built on one
art: the rusher, the powerhouse and the gate opener, and the illusionist and hive less clearly.
With twelve bouts a row this could be noise, but three of the same kind of kit point the same way.
A guess, not a finding: a sharp mind entertains more first cards and chains, and over a two-exchange
look a chain or a step that pays inside two exchanges can beat the slot order that wins the long
fight; a dull mind, seeing three cards, mostly keeps what it would do anyway. This matches what
the first planner bench saw (`planner-foes.md`: three kits worse thinking). Worth checking with the
decision log on these three before changing anything.

**The cloner loses sharp both ways** (25% by instinct and thinking). That is not the search; it
points at something intellect does to a cloner's play outside the planner, worth a look on its own.

**Two sharp-and-dull thinking medics never finish.** All twelve stalemates are the medic build: each
heals as fast as the other wounds, for 25 rounds. By instinct they always finish. The sharp copy is
ahead when time runs out (margin +0.26), but a fight that never ends is a finding for the planner's
score: it has no term for a race that goes nowhere.

## Read this as a baseline

The planner still reads the other fighter's real plan: its forward model plays their true loadout,
or for a thinking opponent the card it last announced (`prediction-check.md`). Only the attributes are blurred, and only for
a dull mind. So both minds here cheat in the same way, and the sharp mind's edge is the size and
depth of its search. Once fair information lands (Part 8: beliefs from cues, never the other's
slots), a sharp mind should also out-read a dull one, and this bench should move. Run it again
then, with the same seeds, and compare.
