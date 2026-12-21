/**
 * Matrix pairs outside the band at `MATRIX_SEEDS` when the matrix landed (audit P0.3), by the
 * row's build: the opponents it beats or loses to too surely. The work list for tuning (P4.1).
 * Remove a pair once it comes inside; never add one to let a change through without saying why
 * in its pull request. The gate opener and the set-up killer were rebuilt from the original
 * pack's own Seven Wicks and killing blow (P5.1): the killer's bench-only blow had no rank, so
 * it hit as hard as an E-rank technique of its power, and a real B-rank one leaves the build
 * outmatched by nearly everyone; the wicks, with an art that needs them lit, made the opener
 * stronger.
 * Rushing in and holding ground were adopted for every fight (`docs/design/combat-ai-plan.md`
 * Part 13b, Phase B): a closer's step lands a light blow, so fighters who keep their distance lose
 * more to those who close (the sensor, trapper and illusionist to the rusher, the puppeteer to
 * the powerhouse), read move by move as kiters caught by someone faster. Most of the rest are one
 * fight in eight past the band.
 * Chakra comes back by the tank's doublings, not as a share of it (the jutsu audit,
 * `prototypes/jutsu-audit/RESULTS.md`), so a medic heals less often over a long fight (the
 * illusionist outlasts them) and the sensor's long game ebbs (foresight outlasts it).
 * Chakra costs read from what a technique does, never its rank (`rules/worth.ts`, Part 13c): a
 * wide area costs four times a single target, and a kick moulded with chakra pays for it, so the
 * area caster (a deep well and a cheap shot now, as the owner chose) is weak at chūnin until its
 * reserves grow, the medic and the gate opener trade differently, and plain body moves gain.
 * Illusions are a contest of chakra control (`rules/verbs/use.ts`, `plan/braced.ts`): the cloner's
 * control fights the illusionist's illusions off, and a braced mind shakes them loose.
 * Techniques catch a point or a whole body (`rules/tags/catches.ts`): a point strike does less to
 * a big body, so the puppeteer's blades do less to the summoner's toads.
 * The far gap was adopted for every fight (`plan/farGap.ts`): crossing between mid and far is the
 * harder step both ways, so the trapper, who must come in, beats the sensor 11 in a hundred where
 * it beat it 27 (100 fights each way). The mimic beats the sensor 68 in a hundred, up from 46,
 * inside the band over a hundred fights but past it on the matrix's eight.
 * Hand signs can be broken up close in every fight: a technique whose tags say it takes signs (a
 * summoning, cast armour, any cast) can come apart with a quick foe in reach. The summoner now
 * loses to the rusher, the mist blade and the cloner, who get in before the calls are made, and
 * the shrouded fighter to the trapper.
 * A blade art reaches only as far as the weapon held (`rules/reach.ts`): a sword's arts cut up
 * close, and only a longer weapon or a technique that names its reach strikes from mid. Over 40
 * fights a pair (before, then after): the gate opener beats the counter-fighter 82 in a hundred
 * (55), its blade arts no longer reaching it at mid; the stalker's Lantern Cut is close only, so
 * the shrouded fighter beats it 17 in a hundred (38); and the Lantern Doll is armed for its blade
 * arts, so the assassin beats the puppeteer 3 in a hundred (17). The sensor against the gate
 * opener (40, was 38), the puppeteer against the hive (85, 83), and foresight (20, 18) and the
 * mimic (13, 15) against the stalker are where they were; the change of rule moved them past the
 * band on the matrix's eight.
 * A crowded cast is weighed against the rest of the plan, and a crowder who broke a caster's seals
 * is reckoned likelier to again, by a bounded margin (`plan/crowding.ts`, `feltCrowding`): once the
 * rusher has broken the mist blade's seals, it cuts rather than raise its fog again. Over 100
 * fights the mist blade beats the rusher 34 in a hundred (38 before), inside the band; on the
 * matrix's eight it wins one, where it won two: noise at eight fights, re-measured after the
 * review's fixes and unchanged.
 * Where a fighter fights is read from what every card does against an equal (`fighterModel.ts`),
 * never one effect's power, and who they are changes only on a clear edge (`IDENTITY_EDGE`). The
 * foreseer and the mimic (taijutsu at their peak) are read as close fighters, but with Gale Heel
 * only 1.25 times their Ember Breath they no longer make for close before anything. Over 40
 * fights a pair (old main, then now): the gate opener beats the foreseer 85 in a hundred (88) and
 * the mimic 88 (85), and the powerhouse beats the foreseer 75 (80): where they were, and past
 * the band on the matrix's eight. They beat the summoner 78 (60) and the illusionist beats the
 * foreseer 23 (42): inside the band.
 * The powerhouse against the versatile fighter is 42 in a hundred over 40 (57 on old main) and 1
 * in 8 on the matrix's seeds. The seeds are not correlated (each is hashed, `core/rng.ts`, and
 * their first draws spread over the range): over 64 fights in blocks of eight the old main's
 * pair won 1, 6, 4, 5, 6, 3, 4 and 4, so the first block's 1 is the low end of eight blocks.
 * The pairs back inside the band at eight seeds were taken off the list when the throws, the
 * identity edge and giving up landed (the fighter model's review).
 * A fighter gives up on getting home only for a distance their plan fights from nearly as well
 * (`keepTrying.ts`, `FALLBACK_SHARE`), never for any attack worth something there. The
 * puppeteer, forced up close by the sealer, used to give up after three steps back and trade
 * plain blows (worth a fifth of its Lantern Doll's at mid); now it keeps stepping back to the
 * doll and beats the sealer 90 in a hundred over 40 fights (65 before). Instinct weighs a
 * technique by how hard it hits, never its price (`weighing.ts`, `choose.ts`); over 40 fights
 * (before the review's fixes, then now) the stalker beats the area caster 73 in a hundred (70),
 * the sensor the gate opener 40 (35), and the foreseer and the mimic the medic 70 each (65):
 * inside the band, and past it on the matrix's eight. The cloner against the shrouded fighter
 * (80, was 78) and the gate opener against the medic (90, 93) came inside on the eight.
 * Giving up reaches instinct and charges too (the behaviour bench, `behaviourCheck.ts`): a fighter
 * who has given up on getting home from where they stand no longer makes for it by instinct, nor
 * charges in with an entry, slotted, chosen or announced (`makingFor`, `stillPlayed`), where before
 * they lost try after try. Over 40 fights a pair (before, then after): the powerhouse beats the
 * puppeteer 95 in a hundred (93), the medic the versatile fighter 93 (88) and the area caster the
 * sensor 13 (15). All three were already past the band over 40 and inside it on the eight by one
 * fight (6, 6 and 2 of 8); they are now 7, 7 and 1 of 8. One goal, a flicker landing at the
 * model's home and the body as set up kept on load moved none of them (measured at each commit).
 * Engagement groups (`plan/groups.ts`) keep a fight with more than one body a side true to one
 * place, and the puppeteer's doll makes its fights two on one. Over 100 fights the puppeteer beats
 * the counter-fighter 19 in a hundred (20 before): where it was, and inside the band; on the
 * matrix's eight it wins 1 where it won 2.
 * Turning your back draws free strikes (`plan/engagement.ts`), and a fight with clones, summons or
 * a doll has groups where they are drawn, so the matrix's eight seeds play differently. Over 100
 * fights (before, then after) the cloner beats the shrouded fighter 73 in a hundred (74), the
 * summoner the cloner 61 (63) and the puppeteer the summoner 32 (31): unmoved, and past the band
 * only on the eight.
 * Distraction (`plan/engaged.ts`) makes an engaged fighter slip less of a summon's blow. Over 100
 * fights (before, then after) the cloner beats the summoner 75 in a hundred (73) and the summoner
 * the mimic 60 (57): unmoved, and past the band only on the eight.
 */
const OUTLIERS_BY_BUILD: Readonly<Record<string, string>> = {
  rusher: 'versatile sealer sensor summoner puppeteer hive dust assassin areaCaster trapper medic',
  powerhouse:
    'sealer trapper medic summoner hive dust assassin rusher shrouded foresight versatile puppeteer',
  versatile:
    'rusher powerhouse areaCaster sealer trapper medic cloner counterer summoner puppeteer hive dust assassin',
  illusionist:
    'stalker mistBlade areaCaster sealer trapper shrouded summoner puppeteer hive dust assassin',
  stalker:
    'illusionist sealer trapper medic summoner puppeteer hive dust assassin mimic areaCaster',
  mistBlade:
    'illusionist sealer trapper medic sensor summoner puppeteer hive dust assassin gates areaCaster rusher',
  areaCaster:
    'powerhouse illusionist medic cloner counterer puppeteer hive dust assassin foresight mimic rusher stalker mistBlade shrouded gates sensor',
  sealer:
    'rusher powerhouse versatile illusionist stalker mistBlade medic sensor cloner counterer shrouded puppeteer hive dust gates foresight mimic',
  trapper:
    'versatile illusionist stalker mistBlade areaCaster medic cloner counterer shrouded summoner puppeteer hive gates assassin foresight mimic rusher powerhouse sensor',
  medic:
    'rusher powerhouse stalker mistBlade sealer trapper puppeteer hive dust assassin foresight mimic areaCaster cloner counterer shrouded gates versatile',
  sensor:
    'mistBlade areaCaster sealer trapper cloner counterer summoner puppeteer hive assassin rusher gates',
  cloner:
    'versatile stalker sealer trapper medic sensor puppeteer hive dust assassin foresight mimic shrouded summoner',
  counterer: 'illusionist sealer trapper medic summoner puppeteer hive dust assassin',
  shrouded:
    'illusionist sealer cloner summoner puppeteer hive dust gates powerhouse medic assassin trapper stalker',
  summoner: 'illusionist trapper puppeteer hive dust assassin gates areaCaster rusher cloner mimic',
  puppeteer:
    'rusher versatile illusionist stalker mistBlade areaCaster trapper medic sensor cloner shrouded gates assassin foresight mimic powerhouse hive sealer counterer summoner',
  hive: 'rusher powerhouse versatile illusionist stalker mistBlade areaCaster sealer trapper medic sensor cloner counterer shrouded summoner dust gates foresight mimic assassin',
  dust: 'rusher powerhouse illusionist stalker mistBlade areaCaster sealer medic cloner counterer shrouded summoner puppeteer hive gates foresight mimic',
  gates:
    'rusher areaCaster sealer shrouded summoner puppeteer hive dust trapper assassin counterer foresight mimic',
  assassin:
    'rusher powerhouse versatile illusionist stalker mistBlade areaCaster trapper medic sensor cloner counterer shrouded summoner hive dust gates foresight mimic puppeteer',
  foresight:
    'versatile mistBlade sealer trapper cloner puppeteer hive dust assassin gates stalker medic',
  mimic: 'mistBlade sealer trapper cloner puppeteer hive dust assassin gates sensor stalker medic',
};

/** The same list as `attacker>defender` pairs. */
export const KNOWN_OUTLIERS: readonly string[] = Object.entries(OUTLIERS_BY_BUILD).flatMap(
  ([a, foes]) => foes.split(' ').map((b) => `${a}>${b}`),
);
