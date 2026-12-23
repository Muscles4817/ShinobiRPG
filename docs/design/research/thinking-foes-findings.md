# Thinking foes in every fight: what they showed

Foes now think ahead in every fight (`engines/plan/mind/planner/`, `docs/design/research/planner-foes.md`
for how). Turning them on everywhere is the point of putting the AI first: a foe that looks for
the best thing to do finds the holes in the rules and in our own default plans. This is the list
of what it found, kept until each is settled. Nothing here has been tuned away.

## Fixed on the way

- **A watched bout's fighters on your side never played their kit when they thought.** The round
  a mind plans from (`asRound`) dropped the fact that the bout is only watched, so the player's
  fighter announced no kit plays: Jiraiya never called Gamabunta or opened Sage Mode, and no one
  played for time against a killer. The round now carries it.
- **A burn or poison that finished someone told its full strength.** The story said a burn took 3
  when 2 was left. Lingering harm now goes through `taken`, as every hit does
  (`lingering.test.ts`).

## Settled with the owner

1. **A thinking fighter now thinks before every exchange,** not once a round. It used to plan one
   or two moves at a round's start and then decide the old way, sometimes on instinct. A plan of
   moves it already holds is kept unless a fresh look beats it clearly (`planner/think.ts`).
   Measured on the bench cast, one look costs about 48 ms on the bench machine (median 38, the
   slowest in twenty about 120), so four a round is affordable off the page's thread. A sharp
   jōnin against the seventh gate now outlasts it every time (`gateSurvival.test.ts`).
2. **A killer since a fighter settled on its move lets a sharp mind think again**
   (`newKiller` in `survival.ts`). What the player sees of a foe's next move is a read, never a
   promise, so a foe changing its mind looks like a misread, which reads can already be.
3. **Whose plan a fighter fights by is kept on the fighter** (`ownPlan`, `plan/ownPlan.ts`), set
   as the fight starts. It was worked out from the round each time, and two readings of the round
   (`asRound`, the instinct moment) had lost it, so a watched fighter of yours never played for
   time. The second time a kind of bug appeared, its cause was fixed.
4. **The far gap is in every fight** (`plan/farGap.ts`): crossing between mid and far is the harder
   step both ways. The far holder's second shot is gone: at that distance a single thrown blade
   is less likely to stop anyone, not more (below).

## Being designed

- **Holding off: hit is not stopped.** The owner's picture: a single kunai at far range almost
  never stops anyone short of a very skilled thrower; a volley of shuriken hits more often but
  lightly, and a closer it hits still gets through, taking the harm (poisoned tips make that
  dearer); a technique that fires many blades is better at far; something heavy, like a giant
  shuriken, stops all but the toughest. Shuriken run out, so coming unprepared is punished. A
  holder with no way to keep someone off and nowhere to hide is in trouble.
- **Default plans walked into a hold-off again and again.** The owner reads this as the game
  needing more ways to close, not a plan to patch: a cheap clone technique to draw the shot while
  you come in (clones already screen a charge, `plan/screening.ts`, but no default plan uses them),
  and the far gap and the hold-off rules above.
- **Thinking casters seldom cast when crowded,** so seals broken up close (a rule on trial) come up
  far less often in versus.

## For the ready sense (`docs/design/ready-sense-plan.md`)

- Hiding is easier the further away you are, even without a technique: in a forest at far range it
  is very easy, and finding someone there by your own senses is hard.
- Most sensing techniques don't reach well at far range (as Neji against the Sound's spider user).

## The benches, played thinking

The pipeline plays every fight by instinct; thinking runs locally, with
`npm run test:thinking -- src/test/bench` for the benches.

**The matrix** (every cast member against every other at chūnin, both sides thinking, 8 seeds a
pair): 22 pairs fall outside the 15–85% band that were inside it by instinct.

- powerhouse against stalker, mist blade, gates, foresight and mimic
- versatile against illusionist, and illusionist against versatile
- sealer against trapper; shrouded against trapper, foresight and mimic
- sensor against powerhouse and stalker
- cloner against counterer and summoner; counterer against mist blade
- summoner against rusher and mist blade
- gates against foresight and mimic; foresight and mimic against stalker

Eight seeds a pair is noisy (one standard error is near 18 points), so the first step is a run at
`REPORT_SEEDS` to see which are real. Foresight and mimic recur: they were the reacting kits the
planner bench already saw do worse thinking.

**The bestiary** (each foe at the scale its danger means, 20 seeds): the retainer captain is
beaten 17.5% (target 18%) and the moss-backed bear 16.7% (target 20%); the wandering sword saint
didn't finish inside 30 seconds.

**The team bench:** the back-row cover and mixed-band tests didn't finish inside 20 seconds.

**Cost:** the whole bench suite took about 34 minutes thinking against about 9 by instinct, most
of it the bestiary and foreign shinobi benches. Their per-test time limits are set for instinct,
so a thinking run shows some as timeouts until those limits read the run.

## After the fighter model (December 2026)

The planner's sense of home (`planner/value.ts`, `control-distance`) now reads where the fighter
model says they fight (`keepAt`, else `homeOfFighter`), not the first effect's lean. A run of the
benches thinking was stopped after more than an hour, so this is what it had shown by then:

- **Who each fighter is** (`fighterHomes.test.ts`) reads the same thinking as by instinct: the
  roster's lines match the kept file exactly. That file reads each fighter as the fight sets
  them up, before anything happens. In a fight the model is read from the body as set up
  (`setUpBody.ts`), not the live stats an empower, a shroud, a sap or a Sense changes (until the
  review it was the live ones, so what a thinking foe chose to cast could move a fighter's home
  mid-fight). (In an agent's worktree the file snapshot can't be written or read and
  the test reports a snapshot-state error either way; it is not a thinking difference.)
- **The bestiary**: 22 of 78 failed before the run was stopped. The one looked into (the samurai
  archer at its own scale) breaks the honesty check, "tells of player, already down": a thinking
  foe's line after the player has fallen ("catches the thread of the illusion and finds" them). It
  fails the same way on the main branch before the fighter model (335143cf), so it is a thinking
  bug of its own, for the event stream, not this change. The rest weren't looked into one by one.
- **Cost**: the bestiary alone ran 29 minutes thinking (about 10 by instinct for the whole
  suite); the matrix, foreign shinobi and team benches hadn't finished.

## With the bench limits lifted (December 2026)

With `benchTimeout` lifting the per-test limits, the bestiary ran thinking to the end: 76 of 78
passed, and only two failed. Both were looked into.

- **The old owl of the pass, a scale below** broke the honesty check ("tells of player, already
  down"): a hidden illusionist struck the owl, the owl's counter answered and felled them, and the
  owl was then told tracing the illusion back to them. Every step of a turn stops once its maker
  falls (`turnGoesOn.ts`) except the trail an attack from hiding leaves (`revealed` in
  `round.ts`), which still rolled and told the trace. It now stops for a fallen attacker too
  (`exposure.test.ts`). The samurai archer's break in the run before was the same: "catches the
  thread of the illusion" is that trace's bank, which has no other caller. It is an engine bug,
  not the planner's: thinking foes go still to counter more often, so they found it. By instinct
  no bench or golden fight reaches it (a probe on the whole instinct bench and the goldens never
  hit it), so nothing moved there.
- **The moss-backed bear at its own scale** was beaten 6.7% of the time thinking (8 of 120;
  27.5% by instinct, against a target of 20%). The illusionist, who beats it 18 times in 20 by
  instinct, beat it none thinking. Two causes:
  - A planner flaw: the race (`planner/value.ts`) counted health point for point, as if every
    body had a human's 100, so the huge bear's 170 made its heals weigh nearly twice what they
    mean. Health now counts as a share of each body's own (`value.test.ts`). The bear is beaten
    12.5% (15 of 120). Human bodies are weighed as before, and instinct never plans.
  - Tuning: Moss Mend is the bear's whole strength. A thinking bear mends whenever it is hurt,
    breaks illusions and gathers to mend again, and outlasts fighters whose plans hold no Gather.
    Without Moss Mend fighters beat it 68% by instinct and 79% thinking; with it at power 12 (18
    now), 35% by instinct and 27% thinking, and still never a scale below. A cost of 24 (16 now)
    barely helped (13% thinking), since a Gather brings back more than that.
    Adopted: Moss Mend heals at 12, and the bear passes its bench both ways.
- **The others near the line**, run the same way (20 seeds an archetype): the retainer captain is
  beaten 20.8% by instinct and 20.0% thinking (target 18%) and the wandering sword saint 24.2%
  and 20.8% (target 20%). Neither mends, so the bear's cause isn't theirs: they sit near the line
  by instinct too.

## Building the model of `combat-ai-plan.md` Part 2b (December 2026)

Each step of the build is measured the same way: the planner bench's report
(`VITE_BENCH_REPORT=true VITE_PLANNER_SEEDS=1 npm run test:thinking -- src/test/bench/planner.test.ts --silent=false`),
484 fights, 22 against each foe, so one foe's row moves about ten points by chance alone. Only the
overall rate and rows that move by far more than that are read.

- **The race body by body** (`planner/race.ts`): foes win 47.5% thinking (46.1% by instinct). The
  fix stops a summon leaving or arriving from counting as healing or harm. There's no thinking
  baseline from before it on the same bench to set it against.
- **Fair information** (`planner/fair.ts`): 46.7%, the same within noise. The look now plays each
  opponent with only the cards the thinker has seen (all of them with Insight), on the plan a
  fighter of their kind would make, instead of their real kit and real plan. Two rows moved more
  than chance easily explains, both down: the assassin 55% → 32% and the area caster 59% → 41%.
  Not looked into one fight at a time; the likely reading is that both timed their blows on the
  hero's real plan, which they had no way to know.
- **The score beyond the race** (`standing.ts`, `ground.ts`, `knowledge.ts`, `threats.ts`):
  47.7%.
- **A fair shortlist** (`search.ts`, `glanced`): 46.9%.
- **Proposals removed** (`proposals.ts`): 46.7%; the kits Recover helped kept it
  (`objectives-choose.md`).
- **Time a fight** isn't read from these runs: other thinking benches shared the machine during
  some of them. Working out each state's terms once (every leaf shares its start) left the
  decisions and the time the same, so the score terms aren't what costs.
- **The counterer** slid step by step through these on one seed (64%, 64%, 55%, 50%, 41%; 73% by
  instinct). Over four seeds it doesn't: 53 of 88 fights won with fair information, 54 of 88 with
  proposals removed. What changed is its style: it waits in Still Water half as often (92 times
  to 46) and wins as much.
- **The estimate where the look stops** (`outlook.ts`): 47.1%. It isn't expected to move the bench
  on its own; it lets the look see past its two exchanges.
- **The search decides.** The look used to keep the move a fighter would make anyway unless a plan
  beat it by 1.5 standard errors over the seeds (the anchor, from `planner-foes.md`: the look
  couldn't see the long run). With the score and the estimate above, the anchor was measured at
  three strengths:

  | Margin a plan must win by | Foe wins thinking | Margin of health |
  | ------------------------- | ----------------- | ---------------- |
  | 1.5 (as it was)           | 47.1%             | -0.034           |
  | 0.75                      | 49.8%             | +0.012           |
  | none                      | 49.2%             | +0.029           |

  Both looser margins beat the old one by about the same; between them it's noise. Adopted: none,
  the plain version of "fighters decide by playing it out", and no hand-set number. What the
  fighter would do anyway is still one of the moves tried. The rows that moved most with no margin
  against 1.5: the assassin 36% to 55%, the summoner 27% to 55%, the stalker 68% to 77% up; the
  sensor 64% to 45%, the gates 77% to 55% down.

- **After the review's fixes** (the look keeps a foe's announced card and what its effects in play
  run on, a tie goes to what the fighter would do anyway, and the glance's plays count as paid, so
  a small budget scores the plans it affords): 49.8%, margin +0.040, 1784 ms a fight. The sensor
  stays down (45%, 64% by instinct); not yet looked into.
- **The look chooses whom to go for** (`targets.ts`): each single card also tried at every other
  foe in sight it reaches (never a shadow clone on its own), the aimed lines ranked with the rest
  by the glance after every plain card, so aims never crowd a card out of it. One-on-one it hardly matters: 50.0% against 49.8%, only rows with summons moved.
  The group bench played thinking, before and after (60 fights a row; the player's side wins):

  | Group fight                    | Before | After |
  | ------------------------------ | ------ | ----- |
  | Team of three v raid (3v3)     | 27%    | 28%   |
  | Team of three v big raid (3v4) | 7%     | 5%    |
  | 2v2 mirrored                   | 37%    | 38%   |
  | 3v3 mirrored                   | 50%    | 45%   |
  | 4v4 mirrored                   | 23%    | 33%   |
  | Two pairs                      | 20%    | 22%   |
  | Area caster team v crowd       | 37%    | 13%   |
  | Sweeper team v crowd           | 0%     | 0%    |
  | Wall team v shooters           | 50%    | 53%   |

  The area caster's team is the one that moved beyond noise. Before, the crowd's rule (the harm a
  foe does over the hits they take to fall) sent it at the versatile fighter, who fell first in 16
  of 20 fights and the caster in none; now the crowd's look goes for the caster, who falls first
  in most. Dropping the one whose areas hit all of you first is what a crowd should find. A first
  version, which never ranked the aimed lines, went further (7%, fights in half the exchanges);
  one that ranked each card's aims beside it crowded later cards out of the glance (20%). It also found an engine bug: a splash whose
  maker a counter felled went on telling the others slipping it (fixed, `feltMidway.test.ts`).

- **The look chooses the ready defence** (`defence.ts`): between rounds, a thinker plays every
  defence it could keep at each distance two exchanges ahead from the new round's start, and
  keeps the best, in place of the table and the wait for enough attacks. A change must beat the
  defence held by about a light blow (3 health), so noise in a short look doesn't flip it.
  One-on-one, foes won 54.5% against 50.0% before it, within the bench's noise (about ±2 points
  overall, ±10 a row); the rusher row fell (68% to 55%), as foes now keep the springing dodge up
  close against one. A fight takes about a third as long again to think (2.3 s against 1.8 s), the
  look spending a quarter of a round's budget on top of the first exchange's. The group bench
  (60 fights a row; the player's side wins), before and after:

  | Group fight                    | Before | After |
  | ------------------------------ | ------ | ----- |
  | Team of three v raid (3v3)     | 28%    | 37%   |
  | Team of three v big raid (3v4) | 5%     | 3%    |
  | 2v2 mirrored                   | 38%    | 45%   |
  | 3v3 mirrored                   | 45%    | 38%   |
  | 4v4 mirrored                   | 33%    | 32%   |
  | Two pairs                      | 22%    | 28%   |
  | Area caster team v crowd       | 13%    | 18%   |
  | Sweeper team v crowd           | 0%     | 0%    |
  | Wall team v shooters           | 53%    | 57%   |

  Nothing moved beyond noise. It did find an engine bug: a step undone by a spring back in the
  same turn was told as a move the turn's lines then denied (fixed, `movers.ts`).

- **The look chooses the hold-off too** (`holdOff.ts`, `readying.ts`): after the defence look, a
  thinker plays every hold-off it could keep at mid and far range, holding nothing among them, two
  exchanges ahead on its own quarter of a round's budget, and keeps the best by the same margin.
  Up close nothing is held, so there is nothing to weigh. One-on-one, foes won 53.5% against 54.5%
  before it, within noise; the rusher row rose back (55% to 68%). A fight takes 2.5 s to think
  against 2.3 s. Over 176 fights (every foe against eight players), thinking foes let a hold-off go
  60 times and changed to another 97 times: dropping it is common but not the rule, most of all
  for the summoner, the illusionist and the dust user. The group bench, before and after:

  | Group fight                    | Before | After |
  | ------------------------------ | ------ | ----- |
  | Team of three v raid (3v3)     | 37%    | 40%   |
  | Team of three v big raid (3v4) | 3%     | 3%    |
  | 2v2 mirrored                   | 45%    | 30%   |
  | 3v3 mirrored                   | 38%    | 37%   |
  | 4v4 mirrored                   | 32%    | 33%   |
  | Two pairs                      | 28%    | 30%   |
  | Area caster team v crowd       | 18%    | 17%   |
  | Sweeper team v crowd           | 0%     | 2%    |
  | Wall team v shooters           | 57%    | 65%   |

  Only the 2v2 row moved past a row's noise, and that by little more. Why a hold-off is often let
  go is the engine's own rules: without one, a foe stepped in on still cuts off the step (its own
  contest) and casts its turn; with one, the shot takes the place of that contest and spends the
  turn, and unless it hurts by about a sixth of health, holds or dazes, the closer arrives the
  next exchange anyway. A caster with a 12-damage gust against a brawler scored about 60 health
  better over two exchanges holding nothing. So the hold-off may be weak against cutting off;
  whether that is right is a design question for the hold-off, not something for the search.
