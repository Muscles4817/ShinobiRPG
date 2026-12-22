# Parked

What is designed or noticed but not being built now: one line each. Nothing here is work in
progress; the goal and the current task are in `plan/STATUS.md`. An idea outside the current goal
gets a line at the bottom, not code.

## Design plans with unbuilt parts

Checked against the code on 17 December 2026, not against the plans' own status lines (several
are out of date; where one is, it says so). The plans themselves are unchanged.

- `bodies-and-grades-plan.md`: all of it (steps 1–9: the wider defence bench, R1–R8 such as outpacing only from S, size for every body, power-ups and gear paying, re-tuned danger bands, age, the content pass).
- `clones-and-elements-plan.md`: all of it (C1–C5, shadow clones giving chakra back, clone training, advanced clones; elements as characters is a direction only).
- `combat-ai-plan.md`: cues replacing the telegraph (and foes reading you by cues), feints, Part 8's commitment rules for foes, archetype identities and combat experience, teammates thinking ahead outside watched bouts, Part 13's leftovers (race-end estimate, timing and the worker on real phones). Its header still says "nothing here is implemented"; most of it is.
- `compounds-plan.md`: Part 5's "left for later" (clan training, an audience with the head, standing with a clan, marriage, the clans' trades).
- `cooking-plan.md`: phase 8, other regions' food in their own towns (only through merchants while Sakyūgakure and Mount Reikon are locked), and 3.1 F "strange and risky" dishes. Its status line lists phases 4, 5 and 7 as unbuilt; they are built.
- `creation-plan.md`: trimming the talent list, the notes Grudge-holder, Glass jaw and Stage fright, the parent who teaches once and the clan's eye.
- `defence-plan.md`: slice 10, durability by build (`SKILL_DEFENCE_SHARE` still 0.8); the rest handed to bodies-and-grades.
- `delivery-tags-plan.md`: step 6, settling the written deliveries that disagree with their descriptions (about 160 listed in `prototypes/technique-tags/REVIEW.md`), and `landing.ts` still reading description words for spread, blast and the burn answer.
- `discovery-and-books-plan.md`: all of it (finding village places, the bestiary book and parts buyer, the bingo book, harvesting, bounties, the content).
- `editor-plan.md`: gear editing and the bench readout (phase 2), foes in full (phase 3), the setting and a runtime schema (phase 4), export (phase 5).
- `field-book-plan.md`: a page of road events met and one of techniques watched in fights.
- `happenings-plan.md`: the "a day is a day" invariant test.
- `hittability-plan.md`: elemental clones casting their nature (step 6, now at odds with clones-and-elements decision 2) and shadow-clone training as growth (step 7).
- `home-plan.md`: the walled house and own compound (still locked), and the rooms after them (dojo for pupils, bath, library alcove, gate crest, residents).
- `jonin-kage-plan.md`: steps 3–10 (renown and the bingo book, pacing and age, leading a team, the senior shinobi, politics, the succession and other endings, clans, war) and step 2's forbidden S shelf.
- `journeys-plan.md`: Part 5's "not yet" list (road-event slots and conditions, places revealed by rumour, maps and the road, selling from a traveller's pack, road memories with a crew, your own bed when a trip passes home, road sights in the field book, the day's sheet naming a first place, Hanebashi's pilgrims).
- `kirigakure-plan.md` (fan pack): the war's endings and Era II, and the world-mark conditions they need on places, schedules, homes, compound stances and festivals.
- `loadout-plan.md`: all of it (the loadout page, what a weapon enables, trade-offs in words, the pouch against what it holds, saved loadouts); only the home gear chest exists.
- `milestone3-plan.md`: spirits (step 2), technique mastery stages (step 3), a second nature (step 4), the Gates as the player's breakthrough and injury (step 5; the fan pack's Gates fight already), wall-walking, a chakra scalpel.
- `missions-plan.md`: possibly a lost charge turning a job into a rescue (decision 5); nothing found in content. The rest is built.
- `progression-plan.md`: "not in this run": the skill tree, teaching juniors, aptitude changes. Its phase headers still say "in progress"; all phases are built.
- `prose-plan.md`: F1 as one realiser module, typed slots (`{place:at}`, `{foe:a}`), full place forms, and the style passes still under way (the budget allows `repeatedLine: 48`).
- `retinue-plan.md`: how the player gets a transplanted eye (6c), the original pack's own retinue fighters (step 7), shamans (step 8); later: silk and shell, foreign strain markets, companion ageing, a "stay home" toggle, light injuries, the toads' mountain. Its Part 4 marks steps 2–4 unbuilt; they are built.
- `rival-plan.md`: "Next": the fates (friend, partner, leaving, Kage, defection, early death), a shared job, an exam bout against your rival.
- `sensei-plan.md`: generated jōnin for other villages, and a replacement when a sensei falls.
- `stat-model-plan.md`: only what bodies-and-grades takes over (body grade words, what S means for bodies).
- `sunagakure-plan.md` (fan pack): breaking a beast, intelligent beasts, spice as a dust kind and trade good. It lists puppets as a gap; they are built.
- `technique-tags.md`: low breath slowing you and a plain Dodge costing breath (item 1), travel time and durations (item 3). Its "still to build" list is stale on entries and item 2.
- `village-places-plan.md`: shrine, teahouse, theatre and dojo places, other pastime games (knot races, arm-wrestling, hanafuda), a town sentō, a wild spring.
- `world-plan.md`: Mount Reikon (step 12), Sakyūgakure as a start village (step 14), act deadlines, leaving without leave (milestone 5).

Built in full, by the same check: `chakra-beasts-plan.md`, `content-pass-plan.md`, `day-end-plan.md` (which no longer describes how the sheet
reads facts), `event-stream-plan.md`, `range-per-foe-plan.md`, `sensei-generation-plan.md`,
`techniques-plan.md`.

## Ideas

- The village changing over the years: a new class of genin graduating each year (your own
  year's classmates are made in `people/graduates.ts`), people dying or retiring, graves,
  funerals and memorials (MJ, 18 December 2026). Ties to the rival's fates and a fallen sensei's
  replacement, above.
- Choosing a response when the watch stops for a blow coming at you (the fight-screen mockup's "How do you meet it?" list): the round is resolved before the watch plays, so this is a new combat system and needs MJ's say-so (`docs/design/fight-screen-plan.md`).
- The watch stage's groups beat by beat: the beats carry one distance, not every pair, so the stage draws the field as the round began until the beats have played. Carrying pair changes on the events that make them would let it move as they happen (`docs/design/engagement-groups-plan.md`, stage 5c).
- The fight view carrying your ready defences all round, not only at the card table, so the watch's stop needn't keep them from there (`useWatching`'s `stageStart`; a save loaded mid-round shows none).
- A blow's told event saying which defence met it and from what distance, so the stop for a blow at you can show what answered rather than what was kept ready (needs MJ: combat contract).
- One key table per screen that both binds the keys and labels the controls (`watchKeys.tsx` and the `KeyCap`s in `WatchControls`).
- The shelved duel and deck engines still give costs in words; adopt `CombatOption.effort` if either is revived.
- The Jutsu tab's cost ("for 12 chakra", `JutsuDetail`, `TechniqueSheet`) drawn with the fight's `EffortTag`, so a cost looks the same everywhere.
- A told line's turn kept apart from its actor: a reaction told in someone else's turn carries the reactor as `actor`, so the acting order marks them done before their own turn comes (`views/actingOrder.ts`).
- The watch screen's shared meters (`fightMeters(view)`, `Gauges`) drawn from the view as the exchange ends, not from the beat: check whether a shared meter shows its end value before the beats reach it, as the acting order did.
- The planner's score terms counting the same thing more than once (a step into reach in ground and the outlook, a win in `ENDED` and the outlook, a body falling in the race, standing, threats and the outlook): make the outlook the one estimate where the look stops and the others its inputs, then measure (`mind/planner/`, review of 21 December 2026).
- Summons recording what the race needs where they are written (`summons.ts`: health on arrival, the share kept on leaving), so `race.ts` stops working it out backwards from `calls`, `summonFates` and `summonShares`.
- `heaviest` (the best blow at a distance) living beside `attackWorthAt` in the fighter model, not in the instinct rules (`survival.ts`), since the planner's threats term reads it.
- The knowledge term charging the same for every card shown; weigh a shown card by what it tells the other side, or drop the term until the guess at a foe's habits exists.
- The score's test fixtures (`contests`, `standing`, `race`, `raceScale` tests) shared in `src/test/planFighters.ts`.
- One check for "its maker has fallen" in a technique's steps (`jutsu.ts` `single`, counters, the hand-placed `turnGoesOn` calls), folded once rather than at each step.
