---
paths:
  - "src/systems/combat/rules/narration*.ts"
  - "src/systems/combat/rules/telling.ts"
  - "src/systems/combat/rules/claims.ts"
  - "src/systems/combat/rules/causes.ts"
  - "src/systems/combat/engines/plan/{fresh,hitVoice,castVoice,falls,summary,chronicle,claims,causes,toldPools,health,staging,storyLevel,templates,banks,wound,voice,wording}*.ts"
  - "src/systems/combat/engines/plan/*Lines.ts"
  - "src/systems/combat/engines/plan/*Voice.ts"
  - "src/game/views/fightReplay.ts"
  - "src/game/views/roundWhy.ts"
  - "src/game/views/roundEvents.ts"
  - "src/test/bench/honesty.ts"
  - "src/test/bench/storyCheck.ts"
---

# Combat: telling the fight

The second half of the recipe "Add or rewrite a combat engine" (its first half is in `.claude/rules/combat-contract.md`).

Name fighters only through `tell` (`rules/telling.ts`): a template's slots (`{a}`, `{a.poss}`,
`{a.s}`, `{t.their}`…) are filled from each fighter's `called` and `grammar` (`CombatantSetup`), so
the player is "you", a spirit "it" and everyone's verbs agree, and the line carries whom it named
for the watch screen; a fighter named again in one sentence is named by their pronoun where it is
plain whose (and a subject pronoun by name again where someone named before would take the same
one), and a template never writes "you" into its words, never opens on a pronoun with no one named
before it, and names a fighter once a sentence (`plan/templates.test.ts` reads every template in the
engine). Plan & Watch picks words fresh (`plan/fresh.ts`: by hash, passing over templates used in
the last few lines, "again" lines when a fighter repeats themself), weighs hits by the share of
health they took (`plan/hitVoice.ts`), tells a technique by how it reaches (its delivery, never its
art: `plan/castVoice.ts`), tells falls and the fight's close (`plan/falls.ts`) and sums the fight up
for its card (`CombatOutcome.summary`, `plan/summary.ts`: a fold of the story's events,
`plan/chronicle.ts`, carried past its trimming: a lost fight lasts until you went down, and its
turning point is the biggest swing before the deciding fall, never the killing blow). **A template
declares what its words claim** (`plan/claims.ts`: who moved or held their ground, a hit came clean,
a pool running low and whose, why it went as it did, that it points back at the line before, that
someone stands, that it tells a fall): the chooser passes over a template the moment's facts don't
bear out (a guarded hit is never "clean", a breath move never "scrapes together chakra", a slip is
told by the cause worked out first), and the told event carries its claims (`ToldEvent.claims`), so
the **honesty check** (`src/test/bench/honesty.ts`, run with the story check after every act the
benches and golden fights play) holds each against the events around it, nothing told of a fighter
already down but their fall, the close and the blow that did it. A bank whose every line claims
something is told only where its caller knows it holds; a line told with no template that fit is
marked `unfit` and fails the check (`plan/banks.test.ts` tells every bank as its callers do). A new
claim is a field there, a fact the chooser fills, and a check. Rules and instructions go in the
view's `prompt`, never the log. Plan & Watch tells its story through one writer (`say`,
`plan/toldPools.ts`: what moved since the last line is recorded before the line, each line read into
its `told` event), and a fighter's health through one (`plan/health.ts`: `setHealth` records who did
it and why; a hit goes through `wound`, which does everything a hit does: a clone pops, a hold
breaks, threads slip, a coward runs, the fallen go down). `patch` can't set health and a lint rule
keeps it out of object literals elsewhere in the engine; another keeps the narration module's
markers (`⟦`) out of every other file. A line written with `reactionLine` says whose defence met
whose attack (`{ by, on }`) and `causeLine` whom its cause is about (the subject: whose attack, step
or hold), its kind read once from `CAUSE_KIND`; a slip's cause comes from the avoid roll's own parts
(`plan/causes.ts`: the part that did most to make it likely). Staging (`plan/staging.ts`) sets each
turn's lines as its maker's (`actor`), where the fight stood and how big the turn was, and the
statuses it changed; each exchange opens with where everyone stands, and as it ends and as an act
hands back the story is brought level with the fight (`plan/storyLevel.ts`). The watch screen's
beats are a fold of the events (`game/views/fightReplay.ts`) between the plan screen's rounds, each
carrying the acting order as it stands then (the order told on the exchange's divider,
`ToldEvent.order`; `game/views/actingOrder.ts`), and only playback sees the beats ahead; the
first exchange's divider opens a round (`opensRound`), and the plan screen says why the last round
went as it did from that round's events (`game/views/roundWhy.ts`: turns off your plan, your
attacks, who hurt you, your defences, what it cost, causes by kind for whom they are about); a slip
with no Dodge ready is stamped `missed`. The benches check after every act that the story folds to
the fight and that no health moves untold (`src/test/bench/storyCheck.ts`).
