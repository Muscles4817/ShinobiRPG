---
paths:
  - "src/game/story/**"
  - "src/game/debrief*.ts"
  - "src/game/encounter/**"
  - "src/systems/missions/story.ts"
  - "src/systems/missions/outcomes.ts"
  - "src/systems/missions/roadEvents.ts"
  - "src/systems/missions/encounterPay.ts"
  - "src/content/shared/road/**"
  - "src/content/shared/encounters.ts"
  - "src/content/voices.ts"
  - "src/content/validateStory.ts"
  - "src/content/validateLedger.ts"
  - "src/content/validateRoadEvents.ts"
  - "src/content/validateTravellers.ts"
  - "src/game/views/missionScene.ts"
  - "src/game/views/storyChoices.ts"
---

# What a mission remembers, and how its story is written

## Decisions (their numbers are kept)

23. **Missions remember.** A run keeps **marks** (flags), **threads** (counters shown as a word
    and dots, `ThreadDef`) and a **ledger** (what changed the outcome, and why, for the debrief)
    (`systems/missions/story.ts`, `outcomes.ts`). Any stage can carry a `when` `Condition`
    (marks, threads, who is along, world marks and village **tallies**: counts kept across jobs
    such as `mercy`, moved by a `tally` effect and read as they stood when the job began); one that doesn't hold is passed over (`game/story/state.ts`
    `settle`), so a story branches by stages appearing, not by a graph. Results carry
    `Outcome`s (effects plus a ledger line): failing forward (`onFailure: 'forward'`) sets marks
    rather than docking pay. Story stages are `decision` (options with a `Tone`: the crew's bond
    and the charge's trust move by their tastes, and whoever felt it most says so; an option
    whose `when` fails may still show, closed, with its `unseen` reason), `camp`
    (pick a few activities before the fire burns down) and `ending` (the first that fits). A
    `leg` with a `region` may bring a road event (`content.roadEvents`, drawn by hash,
    `story/roadEvents.ts`): likelier the more danger its road holds (`ROAD_EVENT_CHANCE`, the leg's
    `danger`, else the job's worst foe), from the events that danger and the season allow, weighted
    by `rarity`, passing over those met lately (`atlas.recentRoad`) and `once` ones met for good.
    An event is a `kind` (`systems/missions/roadEvents.ts`): a written `decision`, or one the game
    gives its choices (`story/roadChoices.ts`, the one that meets the road first, the one that keeps
    clear of it second): an `encounter` of bestiary
    foes no worse than the road (`partiesFor`; trips only, a job's fights being its own), faced as
    the run's `detour` stage or gone round; a `find` taken into the pantry; `weather` waited out
    for part of the day or pushed through; a `sight` that teaches a little (`story/roadAfter.ts`); or
    a `traveller`, one of the pack's people of the road (`TravellerDef`, `content.travellers`, each
    its own road event), met meeting by meeting (`story/travellers.ts`, `atlas.travellers`): a
    meeting that `needs` what an earlier one left them remembering is passed over without it, and
    one may end with a gift (a recipe, a find, word of the nearest place you haven't heard of). A job
    may have a `charge` (whose trust is a thread) and `twists` (a hidden mark rolled at the
    start). What the crew say comes from `content.voices` by moment and trait. The **debrief**
    (`game/debrief.ts`) reads it all back: the ledger line by line with the pay each moved (a
    `noted` outcome, a clue found, gets a stamp),
    each crew member's bond since the start and last word, a grade (clean, rough, botched), and
    on a failure what would have helped (the best approach to the check, or the foe's trick).
    A ledger line's tone is only how it reads; a **setback** is declared where it happens
    (`LedgerLine.setback`: a failed check, docked pay; never a hurt taken on purpose) and the
    grade counts those. A line is something you did, told with a "you", unless it declares its
    own subject (`ledgerSubject: 'its-own'`, validated in `validateLedger.ts`); the debrief never
    guesses grammar from the words.

## Recipes

- **Write a mission's story:** declare its `threads`, an optional `charge` and `twists`; gate
  stages, approaches and options with `when`; give results `Outcome`s with a `ledger` line; end
  on an `ending` stage whose last ending has no `when`. `validateStory` checks every mark read
  is set somewhere, every thread named is kept, tones are real and every region has road
  events. **Add a road event or a voice line:** `content/shared/road/` (everyday, season and
  rough-road files, `wildEvents.ts` for foes, finds, weather and sights, and `travellers.ts` for
  people of the road, validated in `validateTravellers.ts`; an event may ask a
  least road `danger`, `seasons`, a `rarity`, `once`, or world marks it waits on or is closed by
  (`needsWorldMark`, `closedBy`, as a job's); every region a road crosses keeps a
  non-encounter one for any road and season, and a foes event a band its least road may bring,
  validated; effects may name only
  `daylight` and `charge` threads) or `content/shared/talk/voices.ts` (every trait
  needs a line for every moment).
- **Add foes to a mission:** use an `encounter` stage (recon, then an approach, then maybe a
  fight) with a shared template (`content/shared/encounters.ts`: which approaches and recon make
  sense, base alertness, flavour a stage may swap) and a `job` kind; how each way past pays per
  job lives once in `systems/missions/encounterPay.ts`. Give a fight stage a `ground` when it isn't open
  ground (forest, town, room, lake). Keep a plain `combat` stage only where a
  straight fight is the point (a duel, a surprise attack). On team jobs a check falls to the best
  teammate for it (`bestHandFor`, `game/missionRoles.ts`).
