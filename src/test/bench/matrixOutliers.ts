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
 * never one effect's power. The foreseer and the mimic (taijutsu at their peak) are read as close
 * fighters (Gale Heel worth 1.25 times their Ember Breath) and now close in where they used to
 * stand at mid: they run down the casters and are met on their own ground by the close
 * specialists. Over 40 fights a pair (before, then after): the illusionist beats them 10 in a
 * hundred (42), they beat the summoner 82 (60 and 70), the gate opener beats them 95 (88 and
 * 85), and the powerhouse 82 and 85 (80), past the band on the matrix's eight; their fights end
 * in about half the exchanges they did.
 * Pacing keeps chakra for the finisher that is worth most by what it does and that the tank can
 * still pay for (`pacing.ts`), never the technique whose first effect is biggest: the stalker's
 * finisher is its Moonfall Slash (its best art, 7 chakra), no longer Tide Lash (28 of its 91),
 * so it casts Tide Lash rather than hoarding for it, and beats the versatile fighter 75 in a
 * hundred over 40 fights (63). The powerhouse against the versatile fighter is where it was
 * over 40 (55, was 57) and falls past the band on the matrix's eight (13, was 25).
 */
const OUTLIERS_BY_BUILD: Readonly<Record<string, string>> = {
  rusher:
    'powerhouse versatile stalker sealer sensor cloner summoner puppeteer hive dust gates assassin foresight mimic illusionist areaCaster trapper medic',
  powerhouse:
    'sealer trapper medic cloner summoner puppeteer hive dust assassin rusher areaCaster sensor shrouded foresight mimic versatile',
  versatile:
    'rusher powerhouse stalker areaCaster sealer trapper medic sensor cloner counterer summoner puppeteer hive dust assassin foresight mimic gates',
  illusionist:
    'stalker mistBlade areaCaster sealer trapper sensor counterer shrouded summoner puppeteer hive dust gates assassin medic cloner foresight mimic',
  stalker:
    'powerhouse illusionist sealer trapper medic counterer shrouded summoner puppeteer hive dust assassin foresight mimic cloner areaCaster sensor versatile',
  mistBlade:
    'illusionist sealer trapper medic sensor cloner counterer summoner puppeteer hive dust assassin foresight mimic gates areaCaster rusher',
  areaCaster:
    'powerhouse versatile illusionist trapper medic sensor cloner counterer summoner puppeteer hive dust assassin foresight mimic rusher stalker mistBlade shrouded gates',
  sealer:
    'rusher powerhouse versatile illusionist stalker mistBlade medic sensor cloner counterer shrouded summoner puppeteer hive dust gates assassin foresight mimic areaCaster',
  trapper:
    'versatile illusionist stalker mistBlade areaCaster sealer medic cloner counterer shrouded summoner puppeteer hive dust gates assassin foresight mimic rusher powerhouse sensor',
  medic:
    'rusher powerhouse versatile stalker mistBlade sealer trapper summoner puppeteer hive dust assassin foresight mimic areaCaster sensor illusionist cloner counterer shrouded gates',
  sensor:
    'versatile illusionist mistBlade areaCaster sealer trapper cloner counterer summoner puppeteer hive assassin foresight mimic rusher medic gates',
  cloner:
    'rusher powerhouse versatile stalker mistBlade areaCaster sealer trapper medic sensor shrouded puppeteer hive dust assassin foresight mimic gates illusionist',
  counterer:
    'versatile illusionist stalker areaCaster sealer trapper medic cloner shrouded summoner puppeteer hive dust assassin foresight mimic rusher',
  shrouded:
    'illusionist sealer cloner counterer summoner puppeteer hive dust gates powerhouse areaCaster medic assassin trapper stalker',
  summoner:
    'powerhouse illusionist stalker trapper counterer puppeteer hive dust assassin gates areaCaster mimic rusher mistBlade cloner',
  puppeteer:
    'rusher versatile illusionist stalker mistBlade areaCaster sealer trapper medic sensor cloner counterer shrouded dust gates assassin foresight mimic powerhouse summoner hive',
  hive: 'rusher powerhouse versatile illusionist stalker mistBlade areaCaster sealer trapper medic sensor cloner counterer shrouded summoner puppeteer dust gates foresight mimic assassin',
  dust: 'rusher powerhouse versatile illusionist stalker mistBlade areaCaster sealer trapper medic sensor cloner counterer shrouded summoner puppeteer hive gates assassin foresight mimic',
  gates:
    'rusher illusionist stalker areaCaster sealer medic shrouded summoner puppeteer hive dust trapper assassin counterer foresight mimic',
  assassin:
    'rusher powerhouse versatile illusionist stalker mistBlade areaCaster sealer trapper medic sensor cloner counterer shrouded summoner hive dust gates foresight mimic puppeteer',
  foresight:
    'rusher powerhouse versatile illusionist mistBlade sealer trapper medic cloner puppeteer hive dust assassin areaCaster shrouded sensor gates stalker summoner',
  mimic:
    'rusher powerhouse versatile illusionist mistBlade sealer trapper medic cloner puppeteer hive dust assassin areaCaster shrouded gates sensor stalker summoner',
};

/** The same list as `attacker>defender` pairs. */
export const KNOWN_OUTLIERS: readonly string[] = Object.entries(OUTLIERS_BY_BUILD).flatMap(
  ([a, foes]) => foes.split(' ').map((b) => `${a}>${b}`),
);
