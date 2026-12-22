# Engagement groups

Status: approved by MJ on 20 December 2026 (his say-so for a new combat system, `CLAUDE.md`).
To be built in one unattended session, all five stages; see "How this is built" at the end.

Per-foe range (`range-per-foe-plan.md`) gave every pair of foes a distance of its own. It left
one hole: nothing keeps those distances true to a single place. Traced through `movesFor` and
`withMoves`, starting at far:

```
A steps in on X twice    A ── close ── X
B steps in on Y twice    B ── close ── Y
B steps in on X twice    B ── close ── X

A ── far ── Y   (unchanged)
```

B is within reach of both X and Y, so X and Y stand together, and A is within reach of X. Y is
a few steps from A, yet the engine has them far apart. Y can't be hit by A's close-only cards
and can hold A off with kunai as if from across the clearing. Only the stepper's own pairs
change on a move, and teammates have no distance to each other, so nothing ever corrects it.

Groups fix it by making a fight in one patch of ground a thing of its own.

## The model

- **A group** is everyone, from both sides, fighting in one patch of ground. It always holds at
  least one fighter from each side. Teammates standing together with no foe near them are not a
  group: that is still rows and formation.
- **Joining.** A fighter who comes close to a foe in a group joins it, if there's room. Two
  fighters who come close outside any group start one.
- **The cap.** A group holds at most three fighters per side. A fighter who steps in on a full
  side lands next to the group, at mid from everyone in it, and can step in when a place opens.
  This is also what stops groups chaining until the whole fight is one group.
- **Inside a group** every pair of foes is close. Switching targets inside the group is cheap: no
  step, no step contest, no hold-off.
- **Engaged.** Inside a group, each fighter is engaged with the foes they are trading blows
  with: whoever they stepped in on, attacked, or were attacked by up close. The rest of the
  group they are only near. Engagement decides who is busy, who gets a free strike, and who is
  distracted. Two or more engaged with one target is a **pincer**.
- **From outside**, a group is one patch of ground: a fighter outside it stands at one distance
  from everyone in it. This replaces their per-pair distances to its members. Pairs where neither
  fighter is in a group keep per-pair distances as now.
- **Leaving.** A fighter who ends up mid or further from the group leaves it: a step back, a
  body flicker, a knock. A group left with only one side in it ends.

## Turning your back

One rule covers both leaving a group and the opportunity attack:

- A fighter in a group **turns their back** when they leave the group, or when they attack
  someone outside their own engagements (a foe outside the group, or one in the group they
  aren't engaged with).
- When they do, each foe engaged with them who is not **busy** gets a chance at a free strike:
  the basic close blow everyone has. It takes no slot and no loadout.
- A foe is **busy** if one of the turner's teammates is also engaged with them, or if they are
  being attacked this beat from anywhere. That last part makes covering fire work: a teammate
  shooting from range as you step out ties up the foe who would have hit you.
- So leaving is near free when your side outnumbers theirs in the group, and costly when you
  are pincered with nobody to cover you.

## Distraction

A fighter engaged with someone defends worse against an attack from outside their engagements:
a shot from beyond the group, or a blow from a group member they aren't trading with. This is
what makes a brawler up close plus a caster or archer at range a real combination.

## Big moves

Each technique has a spread:

| Spread | Who it reaches                                                                 |
| ------ | ------------------------------------------------------------------------------ |
| Single | The target only.                                                               |
| Splash | The target, and everyone else in their group, who dodge it more easily.        |
| Area   | Everyone in the group, at the same odds.                                       |
| Vast   | Everyone. Every pair goes to far and every group breaks (as a vast blast now). |

A splash or area move reaches the maker's own teammates in the group too.

## Walls

- A small wall covers its maker and one teammate in the same group.
- A big wall (high-level techniques) covers the maker's whole side of the group.
- A wall stops attacks from outside the group. It never stops a foe already engaged with you.

## Numbers set from the benches, not guessed

- The free strike's chance when someone turns their back.
- How much worse an engaged fighter defends against an attack from outside their engagements.
- How much easier a splash is to dodge for those it wasn't aimed at.

Each is tuned against the existing benches (the gang, the bandit chief) and new 2v2 and 3v3
benches built for groups, before it ships.

## Saves

Groups are state and are saved with the fight. A fight saved without them rebuilds them on load
from the pairs standing close, capped per side.

## Stages

1. **State and coherence** (done). Groups, the cap, inside-is-close and outside-is-one-distance. Every
   one-on-one fight plays as before: the goldens and benches show it. Built as `plan/groups.ts`:
   groups are read from the distances (close pairs of foes), so the distances are their one
   source of truth and saves need no new field; `regrouped` rebuilds an old save's as each
   exchange opens. Shadow clones take no place under the cap. The group bench
   (`src/test/bench/groupBench.test.ts`) holds the 2v2, 3v3 and 4v4 fights.
2. **Turning your back** (done). Engagements, busy, the free strike, covering fire
   (`plan/engagement.ts`). Decided while building: the foe faced while drawing back isn't
   turned from (one on one, stepping back draws nothing); a knock, a blast, a blink or a dodge's
   leap draws no free strike, only the fighter's own turn does; a free strike is a full plain
   strike, met by the ready defence as any blow is. "Being attacked this beat" is read as
   attacked earlier in the same exchange. The chance is 0.5: the benches barely move with it (0
   to 0.75 changes no group-bench row by more than the noise), because fighters by their own
   judgement rarely turn their backs (about once a 3v3 fight).
3. **Distraction** (done). An engaged fighter keeps `DISTRACTED_SLIPS` (0.7) of their slips
   against an attack from outside their engagements (`plan/engaged.ts`, read in the avoid roll
   beside footing). Decided while building: it lowers the slip, not a guard or a counter; a shadow
   clone's blow counts as its maker's, so one on one with clones nothing changes; a summon's or a
   doll's does not, since those fights are two on one; it isn't told as a cause. Over 60 fights a
   row at 1, 0.85, 0.7 and 0.55, the team of three against the raid wins 32, 35, 38 and 42 in a
   hundred and the rest stay within noise; the new row, a powerhouse with a versatile caster
   against a powerhouse and a rusher, stays near 20 until 0.55 (30), because the rusher dives the
   caster before the pair can work together.
4. **Spread and walls.** Each technique tagged with a spread, and walls with a size. This is
   content work across the technique packs as well as engine work. Built in two pull requests.
   **Spread** (done): every technique in both packs declares `spread` (`TechniqueDef.spread`,
   checked by `validateTechniques`), and `plan/spread.ts` reads it for whom a technique reaches.
   Decided while building: each spread was judged by one rule from what the technique does, then
   spot-read: a vast area is vast, a wide one an area, a small one a splash; a burst out from the
   user with no area is an area; a volley or a scatter (shape `spread`) or a zone with no area
   is a splash; everything else, and anything that harms no one, single. A splash or an area
   lands on its centre's group (the target, else the foe the maker faces); out of any group, on
   the centre and the foes standing as far from the maker as they do, so one on one nothing
   changes. Its edge slips a splash `SPLASH_SLIPS` (1.5) times as easily; no bench fighter picks
   a splash by its own choice, so 1.5 is set by design (the sweeper row moves not at all from 1
   to 2.5). Close quarters still catch the maker's whole side, as before. **Walls** (done): 32
   substitutions that raise a barrier declare `wall` (`small` or `big`, judged from each one's
   description; checked to be a substitution and never a spin), read in `plan/walls.ts`. Decided
   while building: the maker's own wall still swaps them out of any hit, as before, so one on one
   nothing changes; it shelters a teammate only from outside the group, which already leaves out
   every foe engaged with them; it is asked after the target's own substitution, the first mate
   in the group with a wall ready shelters them, pays for it and is spent as their own wall would
   be; a small wall's one teammate is the first it shelters that round. The benches barely see
   it: no bench mind keeps a wall up for a mate's sake (3 to 9 shelters in 60 fights).
5. **The screens.** Build the new fight screens in `fight-screen-plan.md`, whose scene draws
   groups like this: a group is one locked cluster, its fighters' tags overlapping inside a dotted
   red ring, with a "Locked" stamp above it. Fighters outside any group stand apart. Under each
   foe's tag, a stamp gives their distance from the fighter picked at the top of the scene (you
   by default; tapping a teammate's name switches it), coloured red for close, gold for mid, blue
   for far. A few lines show only what matters this round: an open shot (dotted blue), a hold-off
   kept ready (dashed gold), someone circling round towards a target (dashed, with an arrow). The
   watch screen keeps the clusters and drops the distance stamps.

   Built in three pull requests. **5a, the planning screen's scene** (done): the engine says every
   pair's distance, the groups and this round's lines (`CombatView.spacing`, `plan/fieldView.ts`);
   the game lays the field out as shares of the ground (`game/views/fightField.ts`); the plan
   screen draws it (`FightScene`) in place of the formation strip, with the vitals grouped by side,
   the plan's slots as wide technique rows (`TechniqueCard row`) and a lantern-gold Fight the
   round. Decided: tapping a teammate both reads them and measures from them; a fallen teammate
   measures from you again; the closing line has no arrowhead yet (a marker is distorted by the
   scene's stretched drawing), its colour is its side's. **5b, the rest of the planning screen**
   (done): the round in words with where, when and how many a side (`fightHeading`); what
   matters on the field in a sentence each (`fieldNote`, from the scene's lines); the defence
   ready at each distance, the one where you stand stamped Ready (`readyDefences`); the read on
   a paper slip. Decided: a fighter's seal is the first sound of their short name in kana
   (`people/seal.ts`), or its letters when another's sound is the same, worked out once in the
   game (`views/shortNames.ts`, moved from the UI) for every screen. Costs on the right in their
   resource's colour wait for 5c: options carry their cost only in words, and taking it out of
   the words touches every list that shows them. **5c, the watch screen** (done): the same
   scene as a stage (`FightStage`), whoever acts lit and whoever they act on ringed, the groups
   kept and the distance stamps dropped; the acting order as side-coloured name tags, struck
   through once done; the beat told on a paper slip under the scene, then everyone's vitals,
   the one acting lit; Play in lantern gold. The formation strip it replaced is gone. Decided:
   while the beats play the stage draws the field as the round began, and as it ends once they
   have played, because a beat carries one distance (stamped on the stage's head), not every
   pair; drawing the end state early would read ahead. **5d, the incoming stop and the
   watch on a wide window** (done): when the play stops for a blow at you, "Coming at you"
   across the scene, the defence you keep ready at that distance (`Incoming`, the plan's
   `ReadyRow`) and Carry on, which Enter presses too; on a wide window the told lines, or the
   stop, beside the stage over everyone's vitals, and every watch control showing its key.
   Decided: the view offers the ready defences only at the card table, so the watch keeps them
   from there through the round's exchanges (`stageStart`). The stop says what was kept ready,
   not what met the blow, since `react.ts` decides that (a daze, a clone or a counter can come
   first) and the beat's line tells it; and it shows no chance, since the round is already
   fought. **5e, the plan screen on a wide window, and costs** (done): the scene, the field's
   note and everyone's vitals on the left; the read (or the technique pointed at), your plan,
   the ready defences, who plans and Fight the round (its key shown) on the right. A card's
   cost is its own field (`CombatOption.effort`), shown in its pool's colour: chakra blue,
   breath teal; no card's words carry it any more.

## How this is built

MJ wants every stage built without him, so that when the session ends he can load the game and
play. So:

- **Don't stop to ask.** Where this plan leaves a choice open, decide, note it under "Decided"
  in `plan/STATUS.md` with the reason, and carry on. Anything that truly needs MJ goes under
  "Waiting for MJ" and the work goes on around it.
- **One pull request per stage**, each branched from the one before (stacked), so each stays
  reviewable and the last branch holds the whole thing. MJ merges, as `CLAUDE.md` says; until
  he does, the last stage's branch is the one to play (`npm run dev`).
- **Every stage is done by the definition of done:** `npm run check` and `npm run check:release`
  green, goldens updated and their diffs read, saves migrated with a test.
- **One-on-one fights don't change.** Every stage keeps the existing one-on-one goldens and
  benches as they were; a stage that moves them has a bug.
- **Numbers come from benches.** Add 2v2 and 3v3 benches in stage 1. Tune the free strike, the
  distraction and the splash dodge against them and the existing benches, and give each pull
  request a before-and-after table.
- **Spread tags (stage 4)** go on every technique in every pack, as declared data (decision:
  behaviour comes from data, never names). Judge each from what it does; most are single.
- At the end of each stage, run `/simplify`, then `/code-review`, once each, and update
  `plan/STATUS.md`.
