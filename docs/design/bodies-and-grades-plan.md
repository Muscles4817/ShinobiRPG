# Bodies, grades and size: the plan

Status: **direction agreed in conversation, nothing built.** The reviews it was drawn from are
kept verbatim in the appendix.

Related: `docs/design/clones-and-elements-plan.md` (owns everything about clones: this plan only
points to it), `docs/design/chakra-beasts-plan.md`, `docs/design/discovery-and-books-plan.md`
(the bestiary's per-beast content waits for this plan's creatures).

**What this plan replaces once built.** In `docs/design/stat-model-plan.md`: the body grade words
and "beyond human (S) comes from techniques; base bodies stay human-scale" (decision 4 and R2
change both). In `docs/design/defence-plan.md`: outpacing past a gap (3.4, replaced by R1's
outpacing only from S) and Part 5's bench targets for grade gaps ("one grade up wins most
fights", to be re-set from R1's measurements). The body growth model (speed about one grade
trainable, stamina about two, strength the most) stays as `stat-model-plan.md` states it.

> **Check before relying on it.** Numbers in the appendix are hand calculations (every stat
> assumed mid-grade), not bench results; claims about the code were read at the time and may have
> moved; the earliest reviews predate the decisions below and speak of S as "beyond human" and
> body grades read against athletes. Where the appendix and this page disagree, this page wins.
> Anything not marked **decided** is a proposal.

## 1. Decisions

Made by the owner in conversation; not open unless they reopen them.

1. **The body is not the rank.** Genin graduate as grown adults (18). **Speed is born**: about a
   grade left in it after graduation, and someone slow never becomes fast. **Strength** can be
   built a long way, and bulk past the frame costs speed. **Stamina** is trainable with
   diminishing returns, and is **the pursuer's weapon**: the side that tires second wins a chase.
2. **Below S, speed is an edge, not a blitz.** The slowest elite can still stand and trade with
   the fastest; they are always at a disadvantage, never helpless.
3. **S is the jump.** S blitzes C and below, B fights for its life, A is clearly slower but stays
   in the mix. S spans 40 to 60 and climbing within it keeps mattering.
4. **Chakra users are superhuman from about C/B.** Not only shinobi: samurai, martial artists and
   the more advanced bandits and mercenaries use chakra too. So S is the jump _among chakra
   users_. Ordinary people stay E to D, D the peak of ordinary people.
5. **Real animals.** Animals have their bodies as in life (a wolf or a lion beyond an ordinary
   person, a bear far stronger), made fair by what they lack: no arts, no reads, low judgement,
   trickable, trappable, they flee.
6. **Both packs.** Content work is done in both packs; the original pack (the one that ships)
   must not fall behind.

## 2. The rules

Each rule is one change in the game's model that most of the content fixes follow from. Each
lists what it touches; the appendix section in brackets has the detail.

### R1. A grade means the same everywhere

**Problem.** Every contest is a ratio of ratings (`gapRatio`, `rules/damage.ts`), so at the
bottom of the scale small numbers make big ratios: ordinary against athletic (E 5 against D 10)
is as brutal as S against B, in damage, slipping and pace. Pace (`rules/pace.ts`) lets anyone far
enough ahead outpace a defender entirely, at any grade.

**Change.**

- Count gaps in **grades**, or soften the ratio at low values (a larger offset), so a grade's gap
  reads about the same at every level.
- **Outpacing only from S.** Below S, speed gives a modest lean on slipping, plus who acts first,
  who controls distance and what a chase costs in breath.
- Damage may stay steep; surviving a better fighter is about defence (committed Evade and Brace)
  with breath as the clock.

**Touches.** `rules/damage.ts`, `rules/avoidance.ts`, `rules/pace.ts`, `rules/breath.ts`; every
bench; `defence-plan.md` 3.4 and Part 5 (above). [The model we want; What the game does today;
Proposed changes]

### R2. The scale's words, and the chakra line

**Change.** Reword the body grades (`GRADE_WORDS.body`, `stats/tiers.ts`) for decision 4: D the
peak of ordinary people, C and B beyond them, S beyond other chakra users. Give foes a declared
flag for whether they use chakra, rather than reading it from `maxChakra`, so a plain soldier and
a samurai of the same build read differently. [The model we want; Content review: foes]

### R3. Floors: born stats by the person, trained stats by the years

**Problem.** The floor is too low everywhere: most graduates are E ("ordinary") in the body,
including the rolled median woman (`systems/stats/born.ts`: medians 8.5 men, 6 / 7.5 / 7.5
women). Chūnin barely differ from genin in what is trained. And many bodies are templates: every
pooled sensei (`game/sensei/pool/frame.ts`) and every pooled sensei foe has one body; foreign
shinobi rise 3 points per rank in every stat, speed included; several Suna duelists and chūnin are
flat 10 / 10 / 10 or 23 / 23 / 23.

**Change.**

- Lift the graduate median to about mid D (`BODY_MEDIAN` around 10 to 11), so the low tail lands
  near D, not deep E. E stays for a deliberate frail body (and for civilians).
- **Born stats** (speed, largely perception) vary by person at every rank. **Trained stats**
  (stamina, basic taijutsu, strength towards the frame) climb with service, with floors by rank
  unless someone is deliberately otherwise:

  |                           | Genin | Chūnin                  | Jōnin           |
  | ------------------------- | ----- | ----------------------- | --------------- |
  | Body (strength, stamina)  | D     | high D, stamina often C | C               |
  | Taijutsu (non-specialist) | D     | C                       | C, often high C |

- **No template bodies.** The sensei pool and its foes draw a body by hash from their id, leaning
  by art (around a C median for jōnin). Foreign shinobi: rank lifts only trained stats and the
  art; speed and perception by archetype, varied by village and by person.
- Trained professional fighters who use chakra (samurai, martial artists, mercenary blades) get
  shinobi floors for their grade (read from R2's chakra flag).
- **Floors are a check, not a list of fixes.** Validation compares every authored person to the
  floors for their rank; anyone below declares why (Hayate's illness, Nao's frailty, age under R9).
  So raising people to the floor needs no per-person content lines.

**Touches.** `born.ts`, the pool frame, `shared/foreignShinobi/archetypes.ts`; the pacing,
content, bestiary and foreign shinobi benches; danger bands move with the floor. [The rolled body;
Content reviews: genin, jōnin and senseis, chūnin, foes, duelists]

### R4. How far a body can go: talent leads, anyone can build endurance

**Problem** (`stats/limits.ts`, `systems/profile/gifts.ts`, `shared/builds.ts`, `shared/talents.ts`):

- Speed's room is a fixed step times talent, so a **gift in speed is the weakest speed lever**
  (gifted +1.5, prodigy +3), below the sprinter note (+3) and the slight build (+6). The frame
  decides speed more than talent does.
- Strength and stamina room is a **share of the start**, so a low start stays low (a graduate at
  stamina 5 never passes D) and a gift on a low start does little.
- Mind talents carry body taxes (sensor, perfect control, tactician, iron stomach, prodigy); some
  clans subtract from the body at birth (four of the original pack's six).
- Gifts and notes say the same things twice (a speed gift and sprinter; a flaw and frail).

**Change.**

- Talent is the main speed lever: gifted about a grade over ordinary, prodigy two, above any
  build; builds' speed limits about halved (±3); sprinter the biggest note (+6) or retired into
  gifts.
- Strength and stamina room gets a **fixed step** as well as the share, so anyone can train
  endurance, with diminishing returns.
- Drop body taxes from mind talents; turn clan body penalties into training tilts (`growth`), or
  drop them.
- Settle which of gifts and notes owns each born quality; add born strength and born endurance.
- Frail lowers limits a little as well as growth.

**Touches.** `limits.ts`, `gifts.ts`, builds, talents, clans; the pacing bench (the dead last
must still climb; nobody reaches S speed naturally). [Content reviews: builds and talents, gifts
and flaws, clans, upbringings]

### R5. One body rule for everything that fights

**Problem.** People, companions, summons, animals, chakra beasts, puppets and clones each carry
bulk differently. Size (`rules/size.ts`: toughness, slipping, a hold-off's stop, a step's weight,
a huge body's reach, lifting) reaches almost none of them: no summon, companion, puppet or plain
animal has a size; only four chakra beasts do. Instead a `healthScale` stands in for bulk, and the
sized beasts take health from size, so two health rules run side by side (the huge moss-backed
bear no sturdier than the human-sized cave bear).

**Change.**

- **Every body has a size**: summons, companion kinds, animals, chakra beasts, puppets and frames.
- **Size first for health**: size sets the health of an ordinary body that big; `healthScale` is
  only what a creature adds beyond it (a slug's mass, a puppet's steel), renamed to say so, with a
  migration that checks no fight changes by accident.
- **A `tiny` step** below small (foxes, birds, snakes, scorpions), and perhaps one above huge for
  boss summons and elders (Gamabunta, the moss-backed bear, later tailed beasts).
- **One species, one body.** A species definition (size, body, strength band) that bestiary foes,
  companion kinds and summons refer to and adjust from, so the bestiary's grey wolf and the
  companion forest wolf can't drift apart again.
- **Strength bands by size** for creatures (tiny near nothing, small E–D, large B–A, huge S),
  with chakra on top; chakra beasts above their plain kin by tier (touched a little, changed a
  grade in what its element favours, an elder past anything of its kind).
- **Validated**: perch summons small, mounts large or bigger, a chakra beast above its named kin.
- **Swarms are hives**, not one body (hornets, wasps, moths, gulls): blades and fists do little,
  areas and fire a lot.
- **What a body is made of** (proposal): one declared substance on every body (flesh, wood,
  steel, earth, water, fire, lightning, wind, illusion, swarm) deciding bleeding and sickness,
  tiring, the force a light hit must pass, what happens when it breaks, what it re-forms from, and
  the element that destroys it (through the existing cycle, `overpoweredBy` in `rules/elements.ts`,
  as walls already use it). Puppets are wood and steel; the clones plan's kinds become substances.
- **Clones and constructs**: see the clones plan (C1, C3).

**Touches.** `rules/size.ts`, `plan/sizing.ts`, `SummonDef`, `CompanionKindDef`, `EnemyDef`,
`PuppetDef`, `PuppetFrameDef`, the swarm rules, validation; the bestiary bench; danger re-set.
[Content reviews: … against their size (all six); companions and summons; bestiary animals]

### R6. Techniques ask of the body, and of whoever performs them

**Problem.** `TechniqueNeeds` has only nature, reserves, control and a weapon: nothing asks for
strength, speed, stamina or size, and no technique can require another. Companions' arts open by
bond alone; summons' and puppets' lists are never checked; any mechanism fits any frame.

**Change.**

- `needs.body` (a stat and a grade), used only where the body truly can't (the Gates and ladders
  that tax it, heavy weapon forms, speed forms); elsewhere the body drives the effect instead.
- `needs.technique` (a prerequisite): sphere variants ask for Rasengan; clone combos for Shadow
  Clone (clones plan C4).
- **One check for every performer**: a person, a companion, a summon, a puppet or a clone meets a
  technique's needs or doesn't play it. A companion's bond opens the order; its grown body and
  skill make the move possible.
- Captures and other holds ask for a body big enough (a size need); puppet mechanisms declare the
  frame they fit.

**Touches.** `systems/techniques/techniques.ts`, `canPerform`, `game/companions/arts.ts`,
contracts and puppets, `rules/verbs/cloneKinds.ts`, technique cards and the finder (show the
need). [Content reviews: techniques' body needs; summons' and companions' techniques; puppets'
techniques; shadow clones' techniques]

### R7. Power-ups and copies pay their own price

**Change.** Whatever lifts a body (an empower, a Gate, Expansion) is paid for by whoever carries
it. For clones, see the clones plan (C4: a clone built from its maker's base body, not copied
from their live state). Check an ordinary empower (up to +60%) can't lift a B body to S too easily:
the Gates stay the main road there. [Content reviews: clones' bodies; techniques' body needs]

### R8. Gear meets the body

**Change.** Armour costs **breath first** and speed a little, eased by stamina and strength (today
plate takes up to 40% of speed and no breath). Each weapon class draws on the body its own way
(speed for light blades, strength for heavy); heavy weapons ask for strength or punish a wielder
without it. [Content review: gear]

### R9. Age (to decide)

The game has no age: bodies never decline. Several elders are written weak (Chiyo, Ōnoki, Danzō,
the original pack's clan heads Sayo, Kazane and Mayu). Decide whether age is modelled (bodies
fading from middle age, speed first) or these are raised. [Content reviews: jōnin, duelists]

## 3. Content to fix

After the rules above land (most numbers depend on R1, R3 and R5). Each line is a person or a
creature; the appendix has the current values.

**Fan pack people.**

- Genin: Sakura, Ino, Shikamaru to low D body; Hinata speed D–C; Shino D across; Naruto stamina B;
  Sasuke speed high C, ninjutsu and taijutsu C; Lee speed B (A weights off), stamina B; Neji speed
  C towards B; Tenten taijutsu D to low C; Gai's team stamina C at least.
- Jōnin: Kakashi speed A; Gai speed high A, stamina S or high A.
- Chūnin: Kanae's taijutsu C; flat bodies (Kiyose, Hisui, Tsumugi, Kōro, Hayase) made into people.
- Duelists: real bodies for Baki, Sasori, Temari, Rasa, the Third Kazekage, Darui; Jiraiya,
  Tsunade and Mei speed B at least; Chiyo, Ōnoki, Danzō by the age decision.
- Clans: Kiri and Suna clans' templated +3 / +2 replaced by who they are; size for the big-bodied
  (Hoshigaki, Isana); the Kaguya's bones as a perk or armour.

**Original pack people.**

- Genin: Nao the one deliberate E (high E, speed low D); Shiori D; Kaen strength D, stamina C; Jin
  speed and stamina C, taijutsu D; Kenji speed high C, stamina low D, taijutsu C; Mio taijutsu and
  stamina C; one standout body in the year (Jin strength B, or Kenji speed B). Perhaps an older
  genin team.
- Jōnin: Ito's perception C; Sayo, Kazane and Mayu by the age decision.
- Clans: a born physical clan or two (a speed line, a big-bodied line); body penalties to
  training tilts.
- A civilian upbringing's small body focus from work; perhaps a sheltered upbringing.
- More contracts, and authored puppets beyond the lantern doll.

Everyone below a floor (R3) is caught by the floor check rather than listed here.

**Creatures.**

- Bestiary animals at their real bodies (wolves, dogs and hyenas run you down; cats burst and tire;
  bears far stronger), each from its species (R5); the ash-fell bear and ash-wood boar no longer
  one body.
- Companions: speed and stamina by the animal (sighthound and kite quickest, wolf tireless),
  perception as the sense they're kept for (a hound's nose A), health by mass, a move of its own per
  kind.
- Summons: Bull strength B, Pakkun speed E; Gamahiro's blades within its art (or kenjutsu);
  natures on summons with an element; perhaps a body per Path.
- Chakra beasts: the moss-backed bear and the sand-sea turtle at huge S; the thunder kite above the
  eagle, the tide crab above the shore crab, the wasps above the hornets, the wild mist fox above
  the companion fox.

**Puppets and techniques.**

- Puppets: drop their own perception; the workshop doll's blades within its art; Hiruko's shell a
  guard, not a blade substitution; Kuroari large; ram fists' force from the frame.
- Clone techniques: see the clones plan's content.

## 4. Order of work

1. **Measure first.** Widen the defence bench (`src/test/bench/defenceBench.test.ts`): pure
   defence against one and two grades up, and a speed-only gap, at genin, chūnin, jōnin and S.
   Record exchanges survived, slip rates and breath spent.
2. **R1 and R2 together with R3's floor**: the gap maths, the scale's words and the graduate
   median change the same fights.
3. **R4**: limits and talents (checked by the pacing bench).
4. **R5**: size for every body, one health rule, the tiny step, species; then creature bodies
   (decision 5) and chakra beasts above their kin. The clones plan's elemental clones start after
   this step; the bestiary's per-beast parts and prices (discovery plan) after it too.
5. **R6 and R7**, with the clones plan's C3 and C4: body and prerequisite needs, one check for
   every performer, clones and power-ups paying.
6. **R8**: gear and breath.
7. **Re-tune danger bands once**, here. Steps 2 to 6 each run the benches only to check nothing
   broke; the bands are set after the last rule that moves fights.
8. **Decide age (R9)** on paper, so content isn't fixed twice; building an age model can wait.
9. **Content** (section 3), pack by pack, in both packs.

## 5. Open questions

- Initiative: does speed decide who acts first in an exchange, and how strongly?
- Does the "edge, not a blitz" rule apply to other body stats (strength against toughness), or only
  speed?
- Where S outpacing starts: at S itself, or at a gap from S; and whether the Gates lift you into S
  for pace, as now.
- Whether puppets tire (for clones, the clones plan's open question); the substance proposal in R5
  would decide both.
- A step above huge, or huge's advantages scaling with health.
- Whether body bonuses (clans, upbringings) become a share of the body rather than flat points once
  the scale rises.

## Appendix: the reviews as written

The conversation's reviews, in the order they were written, unedited apart from heading levels
and one corrected value (the kite's speed).
They hold the current values, the hand calculations and the reasoning behind section 3. They
predate this page's structure and some of them predate the decisions: read them for detail, and
let the page above decide.

### The model we want

- **The body is not the rank.** Genin graduate as grown adults (18). Speed is mostly born: someone
  fast at 18 is fast, someone slow never becomes fast. Strength can be built a long way, and bulk
  past the frame costs speed. Stamina can be trained hard, with diminishing returns, and not
  everyone is built for it.
- **Below S, a faster fighter has an edge, never a blitz.** As with elite fighters in real life:
  the slowest of them can still stand and trade with the fastest; they are just always at a
  disadvantage.
- **S is the jump: beyond human.** S speed blitzes C and below, B fights for its life to keep up,
  A is clearly slower but stays in the mix. S spans a wide range (40 to 60), and climbing within
  it keeps mattering. Reaching S should feel huge.
- **Chakra users are superhuman from about C/B (decided).** Not only shinobi: samurai, martial
  artists and the more advanced bandits and mercenaries use chakra too. From about C or B a
  chakra user's body is beyond any ordinary person's. So S is the jump _among chakra users_, not
  the first step past human. Ordinary people (thugs, thieves, pirates who never moulded chakra)
  stay on the human scale, E to D. The body grade words (`GRADE_WORDS.body`: C fine athlete, B
  national class, A world class, S beyond human) read the scale against ordinary people and
  should be reworded to match: roughly D the peak of ordinary people, C and B beyond them, S
  beyond other chakra users. Foes may want a declared flag for which side of that line they
  stand on (whether they use chakra), rather than it being read from `maxChakra`.
- **Stamina is the pursuer's weapon.** An S-stamina fighter can keep pressing in taijutsu and win
  by the other tiring first. The answer is creativity: a quick counter and out, a substitution
  and hiding, a trap. (Direction for substitutions: later, a swap leaves the foe not knowing where
  you went.)

### What the game does today

The game already follows the body model in its stats:

- Body stats are read against real athletes, not rank (`stats/tiers.ts`, `GRADE_WORDS.body`):
  E ordinary, D athletic, C fine athlete, B national class, A world class, S beyond human. Only
  skills (the arts, chakra control) read by rank.
- Speed is `born` (`stats/limits.ts`): about one grade left in it after graduation; strength and
  stamina a couple. Strength over the build's `comfortStrength` lowers the speed limit.
- Grades: E 0–7, D 8–12, C 13–19, B 20–27, A 28–39, S 40–60 (`STAT_TIERS`).

**But the combat maths doesn't match it.** Every contest is a ratio, `gapRatio` in
`rules/damage.ts`: `(a + 1) / (b + 1)`, clamped to 4. It drives damage (raised to `GAP_EXPONENT`
1.8), slipping (`rules/avoidance.ts`, a logistic on the log of the ratio), reads, conditions
taking hold, and **pace** (`rules/pace.ts`): a body's attack starts to outpace a defender at
`OUTPACE_FROM` 1.5× their avoid rating (speed 0.7, perception 0.3) and can't be slipped at all
from `OUTPACE_FULL` 2×; only a swap escapes.

Worked by hand (every stat mid-grade, so approximate):

| Attacker vs defender | Ratio | Damage each way | Pace                           |
| -------------------- | ----- | --------------- | ------------------------------ |
| A (34) vs B (24)     | 1.4   | ×1.8 / ×0.55    | none                           |
| S (45) vs A (34)     | 1.3   | ×1.6 / ×0.6     | none                           |
| S (45) vs B (24)     | 1.8   | ×3 / ×0.33      | about a third of slipping left |
| S (45) vs C (16)     | 2.7   | ×6 / ×0.17      | none left                      |
| D (10) vs E (5)      | 1.8   | ×3 / ×0.33      | about a third of slipping left |

The S rows are close to the model. The last row is the problem: because raw values are small at
the bottom, **ordinary against athletic is as brutal as S against B**, for speed and for every
other contest. A grade means more at the bottom of the scale than at the top, which nobody chose
(the `gapRatio` comment says a ratio of 2 is "about two grades"; true mid-scale only).

Also worth checking: a jōnin purely defending (Dodge ready and Evade) against a good jōnin slips
about 38% of blows against about 57% between equals, taking hits about 1.8× as hard. That is a
few exchanges, which may already be close to the "defending is easier" intuition.

### Proposed changes (to review ?)

1. **Outpacing only from S.** Pace needs the attacker's speed to be beyond human (S) and far
   above the defender's avoid rating. Below S it never applies. Within S, a high S may outpace a
   low S or a top A.
2. **Below S, speed is a steady edge.** A modest lean on slipping and being slipped, plus things
   that are not dodge odds: who acts first in an exchange, who controls distance (stepping in,
   getting away), and what a chase costs each side in breath.
3. **A grade means the same everywhere.** Count gaps in grades (or soften the ratio at low
   values, e.g. a larger `RATING_OFFSET`), so ordinary against athletic is a modest gap in
   damage and slipping too, the same as B against A.
4. **Damage may stay steep; survival is about defence.** A stronger fighter should hit much
   harder. The intuition that defending is easier than attacking belongs to slipping and
   committed defence (a gentler avoid curve, a stronger Evade), with breath, not the grade gap,
   as what ends turtling.
5. **Stamina decides chases.** Make sure the breath pool (`rules/breath.ts`) delivers the
   pursuer who outlasts you, and that swaps and traps are the way out.

### Measure first

Widen the defence bench (`src/test/bench/defenceBench.test.ts`): pure defence against one and two
grades up, **at genin, chūnin, jōnin and S levels**, and a speed-only gap (same skills, one body
a grade faster) at each level. Record exchanges survived, slip rates and breath spent. Expect
today's genin rows to be the worst; after the change, a grade below S should read about the same
at every level, and S should still be the jump.

### Open questions

- Initiative: should speed decide who acts first in an exchange, and how strongly?
- Does the same apply to other body stats (strength against toughness), or only speed?
- Where exactly does S outpacing start: at S itself, or at a gap from S?
- How do the Gates (which lift speed past human) fit: do they lift you into S for the purpose
  of pace, as now?

### Content review: the Konoha genin (fan pack, to review ?)

Their body stats as authored (`packs/naruto/people/genin.ts`, `geninTeamTen.ts`,
`seniorGenin.ts`):

| Genin     | Strength | Speed | Stamina |
| --------- | -------- | ----- | ------- |
| Naruto    | 8 D      | 9 D   | 15 C    |
| Sasuke    | 9 D      | 14 C  | 9 D     |
| Sakura    | 4 E      | 7 E   | 5 E     |
| Ino       | 4 E      | 7 E   | 5 E     |
| Hinata    | 5 E      | 7 E   | 6 E     |
| Shikamaru | 6 E      | 7 E   | 5 E     |
| Shino     | 7 E      | 7 E   | 8 D     |
| Tenten    | 7 E      | 10 D  | 8 D     |
| Neji      | 9 D      | 12 D  | 9 D     |
| Kiba      | 10 D     | 13 C  | 10 D    |
| Chōji     | 20 B     | 5 E   | 13 C    |
| Lee       | 12 D     | 20 B  | 16 C    |

**Problems.**

- **The floor is too low.** Five of twelve are "ordinary" (E) in nearly every body stat, though
  they are grown adults who trained daily since childhood. E should mean a civilian or a truly
  poor build. Graduates sit at D (athletic) or better, C common.
- **Today's maths turns their born speed gaps into blitzes** none of them should have: Lee against
  Hinata is fully outpaced (about 2×), Sasuke against Sakura has about a third of her slipping
  left, Kiba against Ino has started to outpace. None is near S. Lifting the floor (bigger raw
  numbers, smaller ratios) and counting gaps in grades fix it together; either alone half works.
- The relative order is mostly right: Lee fastest, Kiba and Sasuke quick, Chōji strong and slow
  (bulk costs speed).

**Agreed direction.**

- **Sakura, Ino, Shikamaru:** strength and speed low D, stamina D.
- **Hinata:** speed D to C, stamina D (Gentle Fist since childhood).
- **Shino:** D across the body.
- **Naruto:** stamina **B** from the start (his defining body trait).
- **Sasuke:** talented in speed and in his skills, ahead of many chūnin: speed C, high; his
  ninjutsu and taijutsu at chūnin level (C).
- **Gai's team (Lee, Neji, Tenten):** a year ahead and drilled on fitness by a sensei who leans
  on the body: each hyper-specialised in their art, all with a base of taijutsu he drills into
  them, and **good stamina** (C at least, Lee B).
  - **Lee:** speed B, A with his weights off; stamina B.
  - **Neji:** speed C, growing into B (his real strength stays perception: he reads everything).
  - **Tenten:** taijutsu up from 7 to at least D, plausibly low C, after a year sparring with two
    taijutsu specialists; never a great taijutsu fighter, but not ordinary.
- **Chōji:** unchanged.

**Check with it.**

- **Talent and limits must allow the growth we expect.** Speed is born, so its limit
  (`stats/limits.ts`, from aptitude) decides whether Neji can reach B and Lee A. Review their
  authored `talent()` alongside the stats.
- **The player and generated classmates** (`game/student.ts`, the academy file's development)
  should graduate on the same floor, or authored genin and the player read as different species.
- **The original pack's** authored people need the same pass.
- The sensei's lens in play (Gai's ways) should match: a team he trains keeps growing in body.

### Content review: the original pack's genin (to review ?)

The six genin of your year (`packs/original/genin.ts`). There is no older genin team like Gai's.

| Genin         | Specialty                         | Strength | Speed | Stamina | Their art | Taijutsu |
| ------------- | --------------------------------- | -------- | ----- | ------- | --------- | -------- |
| Kaen Hibana   | ninjutsu (fire clan, brash)       | 7 E      | 8 D   | 12 D    | 11 D      | 5 E      |
| Shiori Tōkaku | genjutsu (calm, sees spirits)     | 4 E      | 7 E   | 6 E     | 10 D      | 4 E      |
| Jin Kurogane  | kenjutsu (the instructors' pride) | 12 D     | 9 D   | 10 D    | 13 C      | 7 E      |
| Nao Shimenawa | fūinjutsu ("frail and sharp")     | 3 E      | 6 E   | 4 E     | 12 D      | 3 E      |
| Kenji Oda     | taijutsu (lazy, cunning)          | 9 D      | 8 D   | 6 E     | 8 D       | 8 D      |
| Mio Sakai     | taijutsu (curious, diligent)      | 6 E      | 10 D  | 8 D     | 8 D       | 8 D      |

**Problems.**

- **The same low floor**, and lower than Konoha's: nobody reaches C in any body stat. Shiori is
  ordinary across the body, and Kenji's stamina is ordinary.
- **The two taijutsu specialists are barely athletic at their own art** (8, low D): weaker at
  taijutsu than Kiba, and a fresh graduate who has chosen hand-to-hand as their trade.
- **Jin's taijutsu (7, E)** is thin for a swordsman who drills all day; footwork and close work
  come with the blade.
- **No standout body in the year**: nobody like Lee (speed) or Chōji (strength). The year has no
  physical archetype to measure against.
- **Small gaps already bite**: Mio against Nao is at the edge of outpacing (about 1.5×), from a
  difference of four points of speed.

**Proposed direction.**

- **Nao stays the one deliberate E body.** "Frail" is her build, the exception the floor allows,
  but not civilian-frail: strength and stamina high E, speed low D.
- **Shiori:** body to D; perception stays her standout.
- **Kaen:** strength to D; stamina C (fire clan, endless energy, brash).
- **Jin:** speed C (a fast blade), stamina C (drills), taijutsu D.
- **Kenji, the lazy natural:** a body born gifted and never worked. Speed C, even high C (speed
  is born), stamina stays low D (never trained), taijutsu C (it comes easily to him). A good
  showcase of born against trained.
- **Mio, the diligent student:** taijutsu C, stamina C (she does the work), speed D.
- **A standout body in the year**: give one of them (Jin, of an iron clan, is the natural pick
  for strength; Kenji for speed) a B in one body stat, so the year has a physical extreme.
- Consider an older genin team, like Gai's, so the original pack has seniors to look up to.

### The rolled body: the floor is in the code too

Players and generated classmates get their body from `systems/stats/born.ts`. Its comment says
the class median is "an academy-drilled young adult (D, athletic)", but the medians are strength
8.5 / speed 8.5 / stamina 8.5 for men and **6 / 7.5 / 7.5 for women**, and D starts at 8. So the
median man is barely D and **the median woman is E (ordinary)** in all three, and the spread
("most sit between 4 and 14") puts a large part of every class at E.

Lifting the floor for authored genin means lifting `BODY_MEDIAN` too (something like 10 to 11,
low D to mid D for the median, so the low tail still lands around D rather than deep E), or the
player and their classmates will read as weaker than the authored cast. This moves the whole
game's scale: the pacing bench, the content bench (fresh characters against the genin of their
year and D-rank foes) and the bestiary bench all need re-running, and foes may need lifting with
it. Do it together with counting gaps in grades, since both change the same fights.

### Content review: jōnin and senseis (to review ?)

Read from both packs as the game builds them (authored people plus the composed sensei pool).
Body grades: E 0–7 ordinary, D 8–12 athletic, C 13–19 fine athlete, B 20–27 national class,
A 28–39 world class, S 40+ beyond human.

**Fan pack, authored** (strength / speed / stamina; best art):

| Who                                  | Body                    | Best art      | Notes                                     |
| ------------------------------------ | ----------------------- | ------------- | ----------------------------------------- |
| Might Guy                            | 25 B / 28 A / 30 A      | taijutsu 46 S | the fastest unboosted body in either pack |
| Kakashi                              | 14 C / 24 B / 14 C      | ninjutsu 36 A |                                           |
| Tsume                                | 15 C / 24 B / 17 C      | taijutsu 30 A |                                           |
| Kaname                               | 17 C / 19 C / 20 B      | taijutsu 30 A |                                           |
| Asuma, Masaru                        | about 18 C across       | kenjutsu A    |                                           |
| Hiashi                               | 15 C / 17 C / 15 C      | taijutsu 36 A | perception A                              |
| Chōza                                | 29 A / 12 D / 26 B      | taijutsu 30 A | bulk costs speed: right                   |
| Kurenai, Shion                       | 9 D / 14–15 C / 11–12 D | genjutsu A    |                                           |
| Hayate                               | 11 D / 18 C / 7 E       | kenjutsu 32 A | ill: a deliberate E                       |
| Inoichi, Shikaku, Shibi, Aoba, Ebisu | 10–12 D / 12–13 / 11–14 | A–B           |                                           |

**Original pack, authored:**

| Who                                                          | Body                         | Best art       | Notes                  |
| ------------------------------------------------------------ | ---------------------------- | -------------- | ---------------------- |
| Gōran (sensei)                                               | 22 B / 17 C / 21 B           | taijutsu 31 A  |                        |
| Tetsu (sensei)                                               | 24 B / 17 C / 18 C           | kenjutsu 32 A  |                        |
| Akari (sensei)                                               | 12 D / 12 D / 17 C           | ninjutsu 30 A  |                        |
| Yomi (sensei)                                                | 11 D / 11 D / 11 D           | genjutsu 31 A  |                        |
| Ito (sensei)                                                 | 10 D across, perception 10 D | fūinjutsu 28 A |                        |
| Suzu                                                         | 11 D / 22 B / 13 C           | taijutsu 25 B  |                        |
| Daigo (leader)                                               | 28 A / 14 C / 20 B           | kenjutsu 34 A  |                        |
| Enji (leader)                                                | 14 C / 13 C / 20 B           | ninjutsu 34 A  |                        |
| Sayo, Kazane, Mayu (leaders)                                 | strength 5–6 E, speed 9–12 D | A              |                        |
| Others (Kagerō, Haruto, Bunta, Tamaki, Rokuro, Oboro, Gonzō) | D–C                          | B              | taijutsu mostly 9–12 D |

**The sensei pool** (100 composed senseis, `game/sensei/pool/frame.ts`): **every one has the same
body**, strength 13 / speed 15 / stamina 15 and perception 13, whatever their art, temperament or
past; taijutsu 10 (D) unless it is their art.

**What reads right.**

- No natural body reaches S: S stays for what boosts (the Gates). Gai is the top at low A speed.
- Jōnin bodies sit about a grade above genin, as born speed with a step left after graduation
  allows; bulk costing speed shows (Chōza, Daigo, Tetsu).

**Problems.**

- **Kakashi at B speed is low**: canon has him among the fastest of his generation before any
  boost. A, mid A.
- **Gai is undersold where he is defined**: speed low A, his stamina A. Faster than Lee, and his
  stamina is the whole man: speed high A, stamina S (the one natural S the model might allow, or
  high A).
- **Jōnin stamina**: a decade of missions builds endurance. Several jōnin sit at D (Kurenai,
  Shion, Aoba, Ebisu, Yomi, Ito, Kagerō). Floor C for a serving jōnin, unless deliberate
  (Hayate's illness).
- **Original pack jōnin taijutsu is mostly D** (9–12: "good genin"). Every jōnin has survived
  many close fights: C (chūnin level) as a floor, as most of the fan pack's already are. The two
  packs differ here.
- **Ito, a sensei, is D in everything physical and in perception**: a seal master can be slow,
  but D perception in a jōnin who teaches is thin.
- **The original pack's clan heads Sayo, Kazane and Mayu have ordinary (E) strength.** If they
  are old, that may be the point, but **the game has no age**: bodies never decline. Decide
  whether age is modelled (bodies fading from middle age, speed first) or these are raised.
- **The pool's identical bodies are the biggest structural issue**: a taijutsu-master sensei is
  exactly as fast as a seal master. Under "speed is born", each should draw a body by hash from
  their id (like `born.ts` does for graduates, shifted up a grade for years of service), leaning
  by their art and temperament (a taijutsu or kenjutsu sensei towards speed and strength), so
  no two read the same.
- **Today's maths already makes A blitz C**: Gai (speed 28) against Kurenai (avoid rating about 16) is about 1.7×, inside the outpace zone, though neither is S. Another case for counting gaps
  in grades and outpacing only from S.

**Proposed direction.**

- Kakashi speed A; Gai speed high A, stamina S or high A.
- Jōnin stamina floor C, taijutsu floor C, except where a person is deliberately otherwise.
- Ito's perception to C at least.
- Decide on age; then either let older leaders' bodies fade by rule or raise them.
- The pool draws bodies per sensei, leaning by art, around a C median.

### Content review: chūnin (to review ?)

Every chūnin in both packs, authored (there is no chūnin pool). Strength / speed / stamina;
their best art; taijutsu.

| Pack     | Who                | Where          | Body               | Best art       | Taijutsu |
| -------- | ------------------ | -------------- | ------------------ | -------------- | -------- |
| fan      | Iruka (instructor) | home           | 11 D / 11 D / 12 D | ninjutsu 15 C  | 14 C     |
| fan      | Izumo              | home           | 10 D / 11 D / 11 D | ninjutsu 16 C  | 11 D     |
| fan      | Kotetsu            | home           | 15 C / 11 D / 14 C | taijutsu 16 C  | 16 C     |
| fan      | Hana               | home           | 9 D / 14 C / 11 D  | taijutsu 15 C  | 15 C     |
| fan      | Sōsuke             | Tanzaku        | 9 D / 10 D / 11 D  | ninjutsu 17 C  | 9 D      |
| fan      | Mirei              | Kiri           | 7 E / 11 D / 9 D   | ninjutsu 16 C  | 10 D     |
| fan      | Yuge               | Kiri           | 6 E / 10 D / 9 D   | genjutsu 18 C  | 8 D      |
| fan      | Tora               | Kiri           | 18 C / 11 D / 15 C | taijutsu 17 C  | 17 C     |
| fan      | Nami               | Kiri           | 8 D / 13 C / 10 D  | ninjutsu 16 C  | 12 D     |
| fan      | Shiori             | Kiri           | 9 D / 10 D / 10 D  | fūinjutsu 17 C | 9 D      |
| fan      | Kanae              | Kiri           | 16 C / 10 D / 16 C | kenjutsu 23 B  | 10 D     |
| fan      | Sunao              | Kagerō Landing | 10 D / 10 D / 16 C | ninjutsu 16 C  | 10 D     |
| fan      | Kiyose             | Suna           | 10 / 10 / 10 D     | ninjutsu 16 C  | 10 D     |
| fan      | Gōzan              | Suna           | 23 B / 10 D / 16 C | taijutsu 16 C  | 16 C     |
| fan      | Hisui              | Suna           | 10 / 10 / 10 D     | ninjutsu 23 B  | 10 D     |
| fan      | Tsumugi            | Suna           | 10 / 10 / 10 D     | ninjutsu 23 B  | 10 D     |
| fan      | Hayase             | Suna           | 16 / 16 / 16 C     | ninjutsu 23 B  | 10 D     |
| fan      | Kōro               | Suna           | 10 / 10 / 10 D     | ninjutsu 23 B  | 10 D     |
| original | Rin (instructor)   | home           | 10 / 10 / 10 D     | ninjutsu 14 C  | 13 C     |
| original | Hotaru             | home           | 7 E / 10 D / 9 D   | genjutsu 15 C  | 8 D      |
| original | Gen                | home           | 14 C / 13 C / 12 D | kenjutsu 18 C  | 11 D     |
| original | Nanami             | home           | 6 E / 8 D / 8 D    | fūinjutsu 16 C | **6 E**  |
| original | Masaru             | home           | 15 C / 11 D / 16 C | taijutsu 20 B  | 20 B     |
| original | Nagi               | Port Shiomachi | 13 C / 11 D / 12 D | taijutsu 16 C  | 16 C     |
| original | Tomoshi            | Port Shiomachi | 5 E / 9 D / 8 D    | genjutsu 15 C  | **6 E**  |
| original | Kazuo              | home           | 6 E / 8 D / 8 D    | ninjutsu 16 C  | 8 D      |

**Problems.**

- **Chūnin are barely above genin in body.** Speed sits at 10–11 (D) for almost all of them;
  stamina mostly D. Several Konoha genin (Lee, Sasuke, Kiba) are faster than nearly every chūnin.
  For speed that is right (born, not ranked). For **stamina and basic taijutsu, which are
  trained**, years of missions should show.
- **Taijutsu at E for two chūnin** (Nanami, Tomoshi: 6) and D for most non-specialists: a chūnin
  weaker hand-to-hand than an ordinary graduate. Kanae (kenjutsu B, taijutsu D) repeats the
  swordsman problem.
- **Ordinary (E) strength** for Mirei, Yuge, Hotaru, Nanami, Tomoshi, Kazuo: civilians' strength
  in serving shinobi.
- **Flat placeholder bodies**: Kiyose, Hisui, Tsumugi, Kōro and Rin are 10 / 10 / 10, Hayase
  16 / 16 / 16. Written from a base value, not as people (the same issue as the sensei pool).

**A principle that falls out of all four reviews.**

- **Born stats don't follow rank**: speed (and perception, largely) vary by person at every rank.
  A fast genin can outrun a chūnin; a slow jōnin stays slow.
- **Trained stats climb with years of service**: stamina, basic taijutsu, and strength to the
  frame's limit. Floors by rank, unless a person is deliberately otherwise:

|                           | Genin | Chūnin                  | Jōnin           |
| ------------------------- | ----- | ----------------------- | --------------- |
| Body (strength, stamina)  | D     | high D, stamina often C | C               |
| Taijutsu (non-specialist) | D     | C                       | C, often high C |

**Proposed direction.**

- Lift stamina and non-specialist taijutsu to the chūnin floor; Nanami and Tomoshi's taijutsu and
  the E strengths to D at least.
- Give every flat body a real one (who is quick, who is strong, who is enduring).
- Kanae's taijutsu to C.
- Speeds stay individual; a few chūnin may well be quicker or slower than the rest.

### Content review: foes (to review ?)

Read from both packs as the game builds them: 518 foes (petty 49, armed 135, deadly 237, elite
99). Body grades as above.

#### Human foes

| Danger | Count | Median strength / speed / stamina | Median taijutsu | Taijutsu at E |
| ------ | ----- | --------------------------------- | --------------- | ------------- |
| petty  | 6     | 8 / 10 / 8                        | 5               | all           |
| armed  | 98    | 9 / 9 / 9                         | 7               | 65%           |
| deadly | 219   | 11 / 13 / 11                      | 11              | 2%            |
| elite  | 95    | 14 / 15 / 15                      | 16              | none          |

**Foreign shinobi and their missing-nin** (`shared/foreignShinobi/archetypes.ts`, every village
alike), e.g. the scout: genin 8 / 10 / 8, chūnin 11 / 13 / 11, jōnin 14 / 16 / 14; the
frontliner 11 / 8 / 11 → 14 / 11 / 14 → 17 / 14 / 17; sensor, medic and trapper taijutsu 6 (E)
as genin, 10 (D) as chūnin, 14–15 (C) as jōnin.

- **Every stat, speed and perception included, rises by the same 3 points per rank.** That is
  the opposite of "born stats don't follow rank". The archetypes' leanings are right (a scout
  quick, a frontliner strong, a sensor sharp-eyed); the rank step should lift only trained stats
  (stamina, taijutsu, strength towards the frame) and the art.
- **Every village's scout is the same body**, and every encounter with one is too. Vary by
  village (a lean in the `ShinobiVillage`) and by person (a draw by hash per foe or per fight).
- **Non-fighter archetypes' taijutsu sits under the floors** proposed for genin, chūnin and jōnin.
- **Foreign jōnin are C in body and B in their art** (24–25), below most authored jōnin (A).
  Reasonable for an ordinary jōnin, as long as it is deliberate.

**The pooled sensei foes** (each composed sensei's past has a foe): **all share one body**,
11 / 13 / 11, perception 12, whatever the past or art. The same issue as the sensei pool.

**Ordinary people** (bandits, pirates, thieves, mercenaries, samurai): E–D bodies and E taijutsu
are right for civilians with weapons; E is allowed outside the shinobi. But **trained
professional fighters** are not civilians: the samurai (8 / 8 / 9, taijutsu 7), spear footmen
and mercenary blades should be at least as fit as a graduate (D, stamina D–C). Their leaders
(ronin, retainer captain, wandering sword saint at speed 20 B) read right.

**Lifting the graduate floor moves these too.** If graduates rise to mid D, armed foes at 8–10
fall behind and the danger bands drift. The bestiary bench (`bestiary*.test.ts`) and the
foreign shinobi bench fight each danger at its scale; re-tune the bands with the floor, not after.

#### Animals and spirits

Animals are read on the same human scale, and mostly read as people:

| Animal         | Strength / speed / stamina  | Size, health |
| -------------- | --------------------------- | ------------ |
| grey wolf      | 6 / 10 / 10                 | human, ×0.7  |
| desert lion    | 11 / 9 / 7                  | human, ×1.1  |
| reef shark     | 14 / 13 / 12                | human, ×1.2  |
| old cave bear  | 28 A / 11 / 17              | human, ×1.7  |
| mountain eagle | 4 / 20 B / 8, perception 22 | human        |
| hornet swarm   | 1 / 18 / 4                  | human        |

- **A lion as strong as a fit genin and slower than Lee; a wolf with an athletic human's speed.**
  Real animals are beyond human in speed or strength (S on this scale). Under today's maths that
  would blitz genin; under the proposed S rule it still would.
- **Decided: real animals**, with bodies as they are in life, made fair by what they lack (no
  arts or skill, so no skilled guard and no reads; a low mind and judgement; trickable,
  trappable, they flee), with the understanding that shinobi are superhuman from about C/B. So
  a wolf or a lion is beyond ordinary people (around C to B in speed or strength, a bear's
  strength higher), a genin is right not to meet a lion head-on in the open, and a seasoned
  chūnin or jōnin can. Lands with the grade change, since today's maths would let them blitz.
- **Big animals don't use size.** The cave bear, lion and shark are `human` size with a bigger
  `healthScale`; `size: 'large'` (`rules/size.ts`) already gives toughness, weight in a step and a
  harder body to hold off. Only the chakra beasts (moss-backed bear, sand-sea turtle, serpents)
  use it.
- Spirits and ghosts have almost no body (strength 1–5): right, they aren't bodies.

#### Proposed direction

- Foreign shinobi and rogues: rank lifts trained stats and the art only; speed and perception by
  archetype, varied by village and by person.
- Pooled sensei foes: a body drawn per foe, leaning by their art.
- Samurai, martial artists and chakra-using bandits and mercenaries are chakra users: bodies by the
  same rules and floors as shinobi of their grade. Plain soldiers and thugs who use no chakra stay
  on the human scale (D at best for the trained ones).
- Big animals get `size`; animal bodies are set as they are in life (decided), on the reworded scale.
- Re-tune danger bands alongside the graduate floor.

### Content review: duelists (to review ?)

The versus-only fighters (`packs/naruto/duelists/`): 86, all in the fan pack (genin 7, chūnin 12,
jōnin 47, kage 20). The original pack has none. Strength / speed / stamina.

**What reads right.**

- The fastest bodies are the right people: the Fourth Raikage A (48 S), Itachi (38), Mifune and
  Tobi (34), Hashirama, Madara, Minato, Tobirama, Shisui and Hanzō (30), Deidara, Konan,
  Kimimaro and Sakumo (28). Minato's real speed is his teleport perk, so A in body is right.
- Bulk costs speed: Jirōbō (30 / 12 / 28), Akatsuchi, Gōtetsu, Jūgo, Han.
- The S stamina all has a source: Hidan (50, immortal), Killer B (44, a jinchūriki), Kakuzu (40,
  his hearts). Consistent with S as the jump, as long as the source is why.
- Gaara's weak body (6 / 9 / 10, taijutsu 3) is deliberate: the sand fights for him.

**Problems.**

- **Templated bodies, mostly Suna**: Baki 23 / 23 / 23 (perception 23 too), Sasori 23 / 23 / 23,
  Temari 10 / 10 / 10 (perception 10), Rasa and the Third Kazekage both 14 / 15 / 16, Darui
  20 / 24 / 24 (perception 24). Written from grade values, not as people.
- **Legends undersold in speed**: Jiraiya 18 C and Tsunade 18 C (Sannin, who in canon keep up
  with kage-level fights), Mei 13 C. Under "superhuman from C/B", B is the least for a Sannin.
  Tsunade's strength (26 B) is fine if her monstrous strength comes from her technique, which it
  should, as a boost.
- **Below the jōnin floors**: Tsuru (10 / 11), Tsuzuri (9 / 11 / 11), Oboro Kasumi
  (9 / 12 / 11) and Shizune's strength 9: D bodies and D stamina in serving jōnin.
- **Age again**: Chiyo (strength 5 E), Ōnoki (8 / 12 stamina), Danzō. If old age is why, it
  wants a rule (see the jōnin review), not just low numbers.
- **The original pack has no duelists**: versus there is the authored cast only.

**Proposed direction.**

- Draw real bodies for the templated duelists (Baki, Sasori, Temari, Rasa, the Third Kazekage,
  Darui), each by who they are.
- Jiraiya and Tsunade to B speed at least; Mei to B.
- Tsuru, Tsuzuri, Oboro to the jōnin floor in stamina, unless age or illness is the point.
- Settle age, then Chiyo, Ōnoki and Danzō by that rule.
- With "superhuman from C/B", re-read every duelist on the reworded scale before tuning.

### Content review: companions and summons (to review ?)

#### Companions

The companion kinds (`packs/<id>/companions.ts`, `shared/wildKinds.ts`): an adult's strength /
speed / stamina / perception, health against a person's.

| Kind                                   | Body (adult)                          | Health |
| -------------------------------------- | ------------------------------------- | ------ |
| ninken (fan) / kennel hound (original) | 8 / 14 / 13 / 18 and 7 / 13 / 13 / 16 | ×0.6   |
| stray hound                            | 7 / 13 / 12 / 15                      | ×0.6   |
| sand hound (fan)                       | 10 / 15 / 12 / 13                     | ×0.6   |
| forest wolf                            | 10 / 15 / 15 / 16                     | ×0.8   |
| mist-fox kit                           | 5 / 14 / 10 / 15                      | ×0.5   |
| desert fox                             | 6 / 15 / 12 / 16                      | ×0.4   |
| thunder-kite chick                     | 6 / 18 / 9 / 18                       | ×0.6   |

- **These already read as real animals**: quicker than people and sharp-nosed (speed C, a
  bird high C), with a dog's strength. Close to right on the decided scale, perhaps a dog's nose
  higher (B to A, as Pakkun's 30) and a wolf's strength C.
- **They disagree with the bestiary.** The companion forest wolf is 10 / 15 / 15; the bestiary's
  grey wolf is 6 / 10 / 10. The same animal should have one body. The bestiary is the outlier:
  raise it to the companions' level, and have one source of truth (a kind and its wild foe
  sharing a body, or validated to agree).
- **No size.** A ninken grown big (Akamaru) or a bull-sized hound has no `size`; kinds and
  summons should take `size` as foes do (`rules/size.ts`).

#### Summons

| Contract               | Summons (strength / speed / stamina / perception, health)                                                                                                  |
| ---------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------- |
| toads (fan)            | Gamakichi 6 / 12 / 8 / 10 ×0.5; Gamaken 40 / 6 / 34 ×3; Gamahiro 44 / 12 / 38 ×3.5; Gamabunta 52 / 14 / 48 ×5; Fukasaku and Shima 4 / 18 / 10 / 36–38 ×0.4 |
| Kakashi's ninken       | Pakkun 3 / 12 / 9 / 30 ×0.4; Bull 18 / 16 / 16 ×1.6                                                                                                        |
| snakes                 | great snake 34 / 16 / 26 ×2.5                                                                                                                              |
| slugs                  | Katsuyu 30 / 4 / 40 ×4                                                                                                                                     |
| Reanimation            | First 24 / 22 / 32; Second 20 / 28 / 28                                                                                                                    |
| Doki                   | three alike, 30 / 12 / 30 / 4 ×1.6                                                                                                                         |
| Earth Grudge masks     | three alike, 18 / 18 / 24 ×0.8                                                                                                                             |
| clay bird              | 14 / 30 / 18 ×1.5 (mount)                                                                                                                                  |
| Six Paths              | five alike, 22 / 26 / 22 / 36                                                                                                                              |
| salamanders (original) | kiln newt 5 / 14 / 7 ×0.5; ember salamander 30 / 9 / 24 ×1.6; kiln mother 40 / 7 / 34 ×4                                                                   |
| rats (original)        | undercroft rat 5 / 13 / 8 ×0.5                                                                                                                             |

- **Giants are drawn as human-sized bodies with huge numbers.** Gamabunta is strength 52 and
  ×5 health but `human` size: `SummonDef` has no `size`, so the size rules (toughness, weight
  in a step, shrugging off a hold-off, a huge body's fists reaching mid) never apply, and
  strength and health stand in for them. Give summons `size` (large, huge), and let size carry
  the bulk, with strength S where the creature truly is (a toad the size of a house).
- **Slow giants are right** (Gamaken 6, Katsuyu 4, kiln mother 7): bulk costs speed.
- **Small summons read right** (Gamakichi, Pakkun, the newt, the rat), and the sages' eyes
  (perception A) suit them.
- **Reanimated Hokage are a little below the living duelists** (the First's speed 22 against
  Hashirama's 30): deliberate, since reanimation is a lesser body; keep it so on purpose.
- **Templated groups**: the Six Paths share one body, though each was a different shinobi in
  life; the masks and Doki are constructs, so sameness suits them.
- **The original pack has two contracts against the fan pack's ten**: a content gap for the
  pack that ships.

#### Proposed direction

- One body per animal: the bestiary raised to the companions' level, kind and wild foe agreeing.
- `size` on companion kinds and summons; giants take their bulk from size.
- Perhaps a different body for each Path.
- More contracts for the original pack.

### Content review: clans (to review ?)

What each clan does to the body (`ClanDef.statBonuses`, flat points added at creation;
`modifiers`, growth and limits; `size`; `arts`, which also lean the hidden talent roll and so
the limits, `game/aptitude.ts`). Only body stats shown; arts and mind left out.

| Pack       | Clan                                                                | Strength          | Speed             | Stamina     | Other body                                                |
| ---------- | ------------------------------------------------------------------- | ----------------- | ----------------- | ----------- | --------------------------------------------------------- |
| fan        | Akimichi                                                            | +11               | −1                | +5          | size large, strength limit +10, arts strength and stamina |
| fan        | Inuzuka                                                             | +2                | +4                |             | perception +6, speed grows ×1.1, arts speed               |
| fan        | Uzumaki                                                             |                   |                   | +5          | arts stamina (and reserves +12)                           |
| fan        | Nara                                                                | −1                |                   | −1          |                                                           |
| fan        | Aburame                                                             |                   | −1                |             |                                                           |
| fan        | Uchiha, Hyūga, Yamanaka                                             |                   |                   |             | perception +2 to +6                                       |
| fan (Kiri) | Isana, Shiogama, Hoshigaki, Kaguya, Kurage, Yuki, Suikazan, Uminari | +2 to +3 for some | +2 to +3 for some | +2 for some | every one +3 and +2 to two stats                          |
| fan (Suna) | Kamaitachi                                                          | +2                |                   |             | others none                                               |
| original   | Kurogane                                                            | +6                |                   | +2          | arts strength                                             |
| original   | Hibana                                                              |                   |                   | +4          | arts stamina                                              |
| original   | Tōkaku                                                              | −1                |                   |             | perception +6                                             |
| original   | Shimenawa                                                           |                   |                   | −1          |                                                           |
| original   | Toga (hive)                                                         | −2                |                   |             | perception +2                                             |
| original   | Haibara (dust)                                                      |                   |                   | −2          |                                                           |

**What reads right.**

- Born advantages that run in the blood: the Inuzuka's speed and nose, the Akimichi's frame
  (with `size: 'large'` and a strength limit, the only clan using size or a body limit), the
  Uzumaki's vitality, the Kurogane's strength. Speed bonuses fit "speed is born" exactly: it is
  inherited, not trained.

**Problems.**

- **Most of the original pack's clans take from the body.** Four of six (Tōkaku, Shimenawa,
  Toga, Haibara) subtract strength or stamina; only Kurogane and Hibana add. The pack has **no
  speed clan and no big-bodied clan**: nothing like the Inuzuka or Akimichi. Born physical
  extremes come only from the dice.
- **Flat penalties push clan children into E.** On today's median (a woman's strength 6), Toga's
  −2 lands at 4: ordinary-civilian weak, in a serving shinobi. A scholarly or insect clan that
  trains the body less is about training, not birth: express it as slower growth (a `growth`
  tilt) rather than a born deficit, or drop it once the floor rises.
- **The other villages' clans are templated**: every Kiri and Suna clan gives exactly +3 and +2
  to two stats with no modifiers, so their bodies say little about who they are. Some have
  canon bodies worth giving: the Hoshigaki (Kisame: big, enduring; `size: 'large'`?), the Isana
  (Gōtetsu: big), the Kaguya (bone-armoured berserkers: their bones belong in a perk or armour,
  not stamina points).
- **Starts and limits must agree.** A clan's flat bonus raises where a child starts; the limit
  comes from the talent roll (leaned by `arts`) and `limitBonus`. Check that a clan child who
  starts ahead in a body stat isn't then already near their limit (only the Akimichi move a
  body limit).
- **Flat points shrink as the scale rises.** If graduates' bodies move up a grade, a +2 means
  less; re-read the bonuses then (or make body bonuses a share of the body rather than points).

**Proposed direction.**

- Original pack: a born physical clan or two (a speed line, a big-bodied line), so its year can
  have its Lee or Chōji by blood.
- Turn body penalties into training tilts, or drop them.
- Give the other villages' clans bodies by who they are; `size` for the big-bodied.
- Check every clan's start bonus against its limit, after the floor rises.

### Content review: builds and talents (to review ?)

Shared by both packs (`shared/builds.ts`, `shared/talents.ts`). How far a body can go is set by
`stats/limits.ts`: with ordinary talent, **speed** gets a fixed +5 over where it started (about
a grade), **strength** room of 1.1× its start and **stamina** 1× its start (so they can roughly
double), plus any `limitBonus`.

#### Builds (the frame, a free choice at creation)

| Build    | Start                   | Limits                | Other                                         |
| -------- | ----------------------- | --------------------- | --------------------------------------------- |
| slight   | speed +1                | speed +6, strength −6 | comfortable strength 9                        |
| wiry     | speed +1, stamina +1    | speed +3, strength −3 | stamina grows ×1.15; comfortable 11           |
| balanced |                         |                       | comfortable 13                                |
| sturdy   | strength +1, stamina +1 | strength +3, speed −3 | comfortable 16                                |
| heavy    | strength +2             | strength +6, speed −6 | stamina grows ×0.9; eats more; comfortable 20 |

#### Talents that touch the body (9 of 25)

| Talent          | Weight | Body effect                                   |
| --------------- | ------ | --------------------------------------------- |
| sprinter        | major  | speed +1; speed limit +3; stamina grows ×0.85 |
| hard worker     | major  | stamina grows ×1.2 (and taijutsu, kenjutsu)   |
| prodigy         | major  | stamina −2                                    |
| perfect control | minor  | strength −1                                   |
| sensor          | minor  | strength −1 (perception +3)                   |
| tactician       | minor  | speed −1                                      |
| iron stomach    | minor  | speed grows ×0.9                              |
| frail           | flaw   | stamina grows ×0.85, strength ×0.9            |

**Problems.**

- **The frame decides speed more than talent does.** Slight against heavy is 12 points of speed
  limit, more than two grades in the D–C range, and slight alone (+6) is more than ordinary
  talent's whole speed headroom (+5). A light frame helps, but under "speed is born" the born
  talent should lead and the frame lean.
- **Sprinter, a major note, is worth less than a free build**: +3 to the speed limit against
  slight's +6. The talent for being born fast should be the strongest way to be fast.
- **Incidental body penalties on mind talents**: sensor and perfect control cost strength,
  tactician speed, iron stomach slows speed growth, prodigy costs stamina. None follows from the
  talent; they are counterweights, and under the born model they read as "a clever person is
  born weaker". Weigh a talent by its weight class, not by a body tax; drop these, or give a
  counterweight that belongs to the talent.
- **Stamina's limit is a share of where it started**, so a low start stays low: a graduate at
  stamina 5 can never pass about 10 (D) with ordinary talent, though endurance is what anyone
  can build with hard work. Give stamina a fixed step as well as a share (as speed has a step),
  so the low starter can still reach C, with diminishing returns past it. Strength the same,
  to a lesser degree (the frame matters more there).
- **Frail works only on growth.** A frail body is born: it may want a lower limit, not just slower
  growth (and still the stamina step above, so frail can be trained out of the worst).
- **Missing kinds of born body**: no talent for natural strength (a big, strong frame beyond the
  build) or natural endurance (tireless). With speed, these are the three born advantages the
  model talks about.

**What reads right.**

- Nobody reaches S speed naturally: median start, slight, sprinter and high talent together top
  out around high B to A. S stays for boosts.
- Bulk costing speed lives in the build (`comfortStrength`) and the bulk rule together.

**Proposed direction.**

- Halve the builds' speed limits (about ±3); make sprinter the biggest speed lever (+6, a grade).
- Drop incidental body penalties from mind talents.
- Stamina (and some strength) limits get a fixed step so anyone can train endurance.
- Frail lowers limits a little as well as growth.
- Add born-strength and born-endurance talents.

### Content review: upbringings (to review ?)

Shared by both packs (`shared/upbringings.ts`). Early training is development points on the
academy file (a step is +2 to a stat, dearer as it climbs, `systems/profile/development.ts`); a
`focus` says where some must go; a `soloEfficiencyFloor` keeps solo training paying.

| Upbringing         | Early training | Where it must go                  | Body effect                                                               |
| ------------------ | -------------- | --------------------------------- | ------------------------------------------------------------------------- |
| civilian family    | 0              |                                   | none (self-taught floor in the arts only)                                 |
| shinobi family     | 2              | anywhere                          | only if spent there                                                       |
| orphan             | 2              | 2 into strength, speed or stamina | the only upbringing that builds the body; self-taught floor in body stats |
| clan branch family | 3              | 2 into the clan's arts            | body only for a physical clan (Akimichi, Inuzuka, Kurogane, Hibana)       |
| clan main house    | 4              | 3 into the clan's arts            | as the branch                                                             |

**What reads right.**

- The orphan: tough and quick from the streets, its points going into the body and its body
  training paying on its own. Early training into speed is consistent with "speed is born":
  it happens before graduation, while the body is still growing.

**Problems.**

- **A civilian childhood gives the body nothing.** A farmer's, fisher's or carpenter's child grew
  up working: strength and stamina from labour, no techniques. Today they start with the least
  of anyone and their only edge is in arts they were never taught. A small body focus (strength
  and stamina) would make the civilian start a different start, not only a poorer one.
- **No sheltered start.** The idea that class shapes a child (the clan heir who never carried
  their own shopping, the poor kid who worked) has no body side: every clan child is drilled in
  the clan's arts, and none is soft. A pampered upbringing (a noble or merchant house: more
  money, connections, less body) would give the class theme a physical edge, and pairs with the
  discovery notes (`docs/design/discovery-and-books-plan.md`: what you know of the village by
  upbringing).
- **Clan children's bodies depend on the clan's arts.** A main-house Akimichi child gets three
  more points of body; a main-house Hyūga child none, though Gentle Fist drills the body from
  childhood. That is the clans' arts (see the clan review), not the upbringing, but the two read
  together.
- **Small numbers.** A step of +2 matters a lot on today's low median and less once the floor
  rises; re-read the points then.

**Proposed direction.**

- Civilian: a small body focus from work (strength, stamina), keeping the self-taught floor.
- Consider a sheltered or wealthy upbringing (body down a little, money or standing up).
- Re-read early training's size after the graduate floor moves.

### Content review: gifts and flaws (to review ?)

The academy file's known talent (`systems/profile/gifts.ts`), taken per stat: **gifted** (talent
at least 1.3), **prodigy** (at least 1.6, the genius of the year only) or **flawed** (at most
0.65; starts 1 lower, gives back 2 development points). Talent multiplies growth and sets the
limit: `limit = start + talent × (start × share + step)` (`stats/limits.ts`), with speed a fixed
step (share 0, step 5) and strength and stamina a share of the start (1.1 and 1).

What a gift is worth on a body stat, from the median man's start (8.5; the median woman's
strength 6 in brackets):

|                     | Speed limit                | Strength limit | Stamina limit |
| ------------------- | -------------------------- | -------------- | ------------- |
| flawed              | 10.8 (from a start of 7.5) | 12.9           | 12.4          |
| ordinary talent (1) | 13.5                       | 17.9 (12.6)    | 17.0          |
| gifted (1.3)        | 15.0                       | 20.7 (14.6)    | 19.6          |
| prodigy (1.6)       | 16.5                       | 23.5 (16.6)    | 22.1          |

**Problems.**

- **A gift barely moves speed's limit.** Speed's room is a fixed step times talent, so gifted is
  +1.5 over ordinary and prodigy +3: **a gift in speed is the weakest speed lever in the game**,
  below the sprinter talent (+3) and well below the slight build (+6), and even the genius's
  prodigy gift only equals sprinter. Under "speed is born", a born gift for speed should be the
  strongest lever there is. (Talent still speeds growth, but growth eases near the limit, so a
  low limit is what binds.)
- **Strength and stamina gifts depend on the start.** The room is a share of where you began, so
  a gifted woman's strength (14.6) stays below an ordinary man's (17.9), and a gift on a low
  start does little. A gift should promise somewhere to go whatever the start (the fixed step
  proposed for stamina and strength in the builds and talents review fixes this too).
- **Two systems say the same thing.** A gift in speed and the sprinter talent; a flaw in stamina
  or strength and the frail talent; a gift in stamina and the hard worker. Decide which says what:
  gifts are per-stat talent (how fast and how far), so the born body belongs there; the notes
  should then be things a gift can't say (a first step quicker than the rest, a body that
  recovers, a frame beyond the build).
- **Flaws read right**: a flawed body stat is the deliberate E the floor allows (a frail body, a
  slow one), it starts low, grows slowly, stops early, and pays for itself in points elsewhere.

**Where the player's speed can reach today**, for comparison with the cast: a median start with
ordinary talent tops out around 13.5 (C). Only stacking a high born roll, the slight build, the
sprinter note and a prodigy's gift reaches A; Lee's B to A is out of reach for almost every
player.

**Proposed direction.**

- Make talent the main lever on speed: scale speed's room by talent more steeply (or a gift adds
  to the speed limit directly), so gifted is about a grade over ordinary and prodigy two, above
  any build.
- Give strength and stamina room a fixed step as well as the share, so gifts promise growth from
  any start.
- Settle which of gifts and notes owns each born quality, and retire or repurpose the overlap
  (sprinter, frail).

### Content review: bestiary animals (to review ?)

The 40 animals and chakra beasts (`content/shared/bestiary/`, plus each pack's own), read
against the decided scale: **real animals**, ordinary people E to D (D the peak of ordinary
people), chakra users beyond them from about C/B. Strength / speed / stamina / perception now,
then a rough real reading.

#### Plain animals

| Animal                                          | Now               | Size, health   | Real reading (proposed)                                                      |
| ----------------------------------------------- | ----------------- | -------------- | ---------------------------------------------------------------------------- |
| grey wolf                                       | 6 / 10 / 10 / 12  | human ×0.7     | strength C, speed B, stamina B (they run all day), nose B                    |
| wolf pack leader                                | 8 / 10 / 10 / 12  | human ×0.9     | as the wolf, a step stronger                                                 |
| wild dog                                        | 6 / 11 / 10 / 13  | human ×0.6     | strength D, speed C, stamina C                                               |
| guard dog                                       | 9 / 13 / 11 / 15  | human ×0.6     | strength C, speed C, nose B                                                  |
| poacher's hound (original)                      | 7 / 10 / 8 / 10   | human ×0.6     | as the guard dog                                                             |
| wild boar                                       | 10 / 8 / 9 / 6    | human ×0.8     | strength C, speed C (a boar outruns a man), stamina C                        |
| ash-wood boar (original)                        | 14 / 9 / 12 / 8   | human ×1.4     | as the wild boar; the same body as the ash-fell bear                         |
| striped hyena                                   | 7 / 6 / 7 / 5     | human ×0.7     | strength C (the bite), speed C, stamina B                                    |
| old cave bear                                   | 28 / 11 / 17 / 13 | human ×1.7     | strength A, speed B over a short dash, stamina B; **large**                  |
| ash-fell bear (original)                        | 14 / 9 / 12 / 8   | human ×1.4     | a bear: as the cave bear; **large**                                          |
| desert lion                                     | 11 / 9 / 7 / 9    | human ×1.1     | strength A−, speed B in a burst, **stamina D** (a cat tires fast); **large** |
| forest tiger                                    | 16 / 12 / 10 / 11 | human ×1.4     | strength A, speed B in a burst, stamina D; **large**                         |
| reef shark                                      | 14 / 13 / 12 / 13 | human ×1.2     | strength B, speed B in water; **large**                                      |
| mountain eagle                                  | 4 / 20 / 8 / 22   | human ×0.5     | speed A (the stoop), eyes A, strength D (talons)                             |
| marsh viper, sand viper                         | 2 / 15 and 8 / 4  | human ×0.3     | a strike at B speed; the sand viper should match the marsh one               |
| giant salamander, shore crab                    | 13–14 / 4 / 15–16 | human ×0.9–1.3 | slow and strong: read right; the salamander **large**                        |
| hornet swarm, centipede, moray, tanuki, macaque | small bodies      | ×0.4–0.8       | read right in shape; a macaque is stronger than a man for its size (D)       |

#### Chakra beasts

Animals changed by chakra should sit **above** their plain kin, as chakra users sit above
ordinary people. Mostly they do (the ember-tusk boar 15 / 10 / 14 over the wild boar), but:

- **The moss-backed bear (a chakra beast, huge) has strength 24 B; the plain old cave bear has
  28 A.** The changed bear is the weaker. Lift it above any plain bear.
- The thunder-kite (speed 20) is no faster than the plain mountain eagle (20).
- Once plain animals rise to their real bodies, every chakra beast must rise with them.

#### Problems

- **Most animals read as people**, a grade or two under life: wolves, dogs, boars, hyenas and big
  cats sit at athletic-human D in speed and strength.
- **Two bears on two scales**: the cave bear's strength 28 against the ash-fell bear's 14. And the
  original pack's ash-fell bear and ash-wood boar share one body.
- **Big animals don't use size**: bears, lion, tiger, shark and the giant salamander are `human`
  size with a bigger health scale; `large` gives toughness and weight the rules already use.
- **Stamina should say what kind of hunter it is**: cats burst and tire, dogs, wolves and hyenas
  run you down. With breath as the clock (`rules/breath.ts`), a lion that gasps after a dash and
  a wolf pack that never tires are two different fights, as in life.
- **What they lack is already right**: low taijutsu (no skilled guard), intellect 2 (no reads,
  no plan), cowardice in many. Keep it: that is what lets a chakra user win against a body
  stronger than theirs.

#### Danger moves with them

Real bodies make animals more dangerous to a fresh genin: a wolf pack at speed and stamina B is
no longer petty. Re-set `danger` from the new bodies (the bestiary bench fights each at the scale
its danger means), and keep health low where the animal is small (a kunai still ends a wolf).

#### Proposed direction

- Raise plain animals to their real bodies, with stamina by how they hunt.
- One body per animal across the bestiary, companions and packs (bears agree; wolves agree with
  the companion wolf).
- `size: 'large'` for bears, big cats, sharks and the giant salamander.
- Chakra beasts above their kin.
- Re-set animals' danger after the change.

### Content review: puppets (to review ?)

A puppet is driven, not minded (`rules/puppets.ts`, `drivenAttributes`): its strength and stamina
are the frame's own; its speed and arts are the frame's **only as far as its master's chakra
control** works the threads; its intellect, perception and willpower are its master's.

| Puppet                  | Strength / speed / stamina    | Arts                                    | Health         |
| ----------------------- | ----------------------------- | --------------------------------------- | -------------- |
| Karasu (fan)            | 16 / 23 / 16                  | kenjutsu 23                             | ×1.2           |
| Kuroari (fan)           | 23 / 10 / 23                  | kenjutsu 23                             | ×1.6, armoured |
| Father, Mother (fan)    | 23 / 23 / 16 and 16 / 23 / 16 | kenjutsu 32                             | ×1             |
| Hiruko (fan, worn)      | 23 / 16 / 32                  | kenjutsu 32                             | ×2, armoured   |
| Third Kazekage (fan)    | 16 / 23 / 16                  | ninjutsu 44 (iron sand, kept from life) | ×1.2           |
| workshop doll (fan)     | 10 / 16 / 10                  | kenjutsu 16                             | ×1             |
| lantern doll (original) | 10 / 10 / 10                  | kenjutsu 10                             | ×0.9           |

Built frames (shared): light doll D / C / E, fighter C / B / C, heavy B / D / B, shell
B / C / A (worn).

**What reads right.**

- **Speed capped by the master's control** is the right shape for "a body built, never minded":
  a C-control master works a B-speed frame at C. A puppet is as quick as its puppeteer's hands,
  not as quick as its wood.
- The frames trade as bodies should (the heavy frame strong and slow, the fighter quick, the shell
  enduring).

**Problems.**

- **A puppet's own perception is dead data.** The master's mind replaces it, so Mother's 23
  against Father's 16 (or the lantern doll's 5) changes nothing. Drop the field from puppets, or
  let a frame's eyes (a sensor mechanism) add to the master's.
- **Templated values.** The fan puppets are written in grade values (10, 16, 23, 32, 44) and
  several share bodies; the original pack has one authored puppet (the lantern doll, the weakest
  of all) besides the built frames.
- **Does a puppet tire?** Its stamina is its frame's endurance, but a machine has no breath. If
  puppets draw on a breath pool in fights, that is wrong in the same way as clones tiring (the
  clones notes decided clones don't tire). Check how breath treats puppets.
- **Fixed frames fall behind a rising scale.** When chakra users' bodies move up, a frame's body
  doesn't. Re-read frames and puppets (and `builtValue`'s craft and material reach) on the new
  scale, so a master-crafted shell still stands with a jōnin's body.

**Proposed direction.**

- Drop or repurpose puppets' perception.
- Puppets don't tire (no breath), like clones.
- Re-read frame bodies against the new scale; give the original pack authored puppets beyond the
  lantern doll.

### Content review: techniques' body needs (to review ?)

#### What a technique may ask of the body

`TechniqueNeeds` (`systems/techniques/techniques.ts`) has four fields: an element `nature`,
`minReserves`, a chakra `control` grade and a `weapon`. **Nothing asks for strength, speed or
stamina.** Beyond needs, a technique asks only that its rank sits at or below the user's grade in
its art (`canPerform`, `learnBlocker`).

| Pack     | Techniques | No needs | nature | reserves | control | weapon | body |
| -------- | ---------- | -------- | ------ | -------- | ------- | ------ | ---- |
| fan      | 801        | 569      | 114    | 35       | 45      | 77     | 0    |
| original | 411        | 298      | 40     | 3        | 15      | 63     | 0    |

**Problem.** Under "the body is born", a body move is gated only by skill. A slow taijutsu
specialist at grade can master a move built on speed, and anyone at grade can open the Gates,
which in the setting are survivable only for a body conditioned for years. The body counts only
inside the fight (speed drives pace and slipping; strength drives blow power).

**Proposed (?).** Add a body need (`needs.body`: a stat and a grade), used only where the body
truly can't (CLAUDE.md: only real prerequisites lock): the Gates and other ladders that tax the
body (stamina, perhaps strength), heavy weapon forms (strength: a greatsword or a polearm's big
cuts), a body flicker or speed form (speed). Everywhere else, let the body drive the effect
instead of locking it (a speed move driven partly by speed, as pace already is). Read the needs
on technique cards and in the finder, so the player sees why.

#### What techniques do to the body: power-ups

Power-ups (`empower`, `rules/verbs/empower.ts`) raise the boosted stats by a **share** of the
user's own value: up to 60% for an ordinary empower (from its power and the user's art), and by
step for a ladder (`rules/verbs/ladders.ts`): the Gates 15%, 25%, 40%, 55%, 70%, 90%, 115% and
160%; Sage Mode 30% and 45%; the original pack's wicks a little under the Gates.

**What reads right.**

- **A share, not points, is the born model in action**: the fast get faster, the slow stay
  relatively slow. Lee (speed 20) reaches A at the third gate and S at the seventh; Gai (28)
  reaches S at the fourth. S comes from boosts, as decided.
- **Shares survive a rescale.** If bodies move up a grade, power-ups need no retuning.
- The price is the body's: health or breath each exchange, eased by willpower, and injuries to
  strength or stamina after the fight for the Gates.

**Questions.**

- With chakra users superhuman from about C/B, check that an ordinary empower (up to +60%) on a
  B body doesn't reach S too easily; the Gates should stay the main road there.
- Which empowers would need a body need under the proposal above (the Gates certainly; a
  jinchūriki's cloak no, the beast pays; Sage Mode perhaps stamina).

### Content review: gear's effect on the body (to review ?)

Gear never adds to a stat (decision 18); it changes how the body's stats are used. Where the
body comes in (`rules/armour.ts`, `rules/weapons.ts`, `rules/weaponClasses.ts`):

- **Armour slows**: a share of speed (light 0, flak 10%, heavy 25%, plate 40%) for a wearer with
  no strength, carried off in proportion to strength and wholly at 40 (`STRENGTH_CARRIES`, S).
- **A cut's power** is the weapon art at the blade's mastery (60%) and the body (40%): the
  average of strength and speed, **the same for every class** of blade.
- **A blunt blow** is the art (60%) and strength (40%).
- **A throw** is the art and perception (aim); the body adds nothing.
- **A weapon's speed in the hand** (−1 slow to +2 very fast) makes its blows arrive 4% faster per
  step; nothing else about the wielder's body matters to which weapon they carry.

**What reads right.**

- Gear changes the cards, not the stats: the body stays what it was born and trained to be.
- Strength carrying armour is the right idea.

**Problems.**

- **Armour costs speed where it should mostly cost breath.** A trained wearer in armour loses
  some quickness, but the real price of weight is tiring sooner. Today plate takes up to 40% of
  speed and no breath at all. With breath as the fight's clock (`rules/breath.ts`), armour should
  drain breath faster (eased by stamina and strength) and slow a little, so heavy armour is a
  choice to win early or be ground down, as the stamina notes want.
- **Only S strength carries armour freely.** With chakra users superhuman from about C/B, a B
  samurai (strength 24) still loses 16% of speed in plate. If armour moves to breath, this
  matters less; otherwise lower the carrying threshold to where a seasoned chakra user stands.
- **Every blade draws on the body alike.** A light blade and a greatsword both use the average of
  strength and speed. A light blade should lean on speed, a greatsword, polearm or club on
  strength, so a weapon suits a body (a strong, slow fighter to a greatsword; a quick one to a
  tantō).
- **Heavy weapons ask no strength.** A weak wielder swings a greatsword with full skill; its weight
  shows only as a slightly slower arrival. Either a strength need on heavy weapons and their forms
  (with the body need proposed for techniques), or a wielder under the weapon's weight is clumsy
  (slower still, less guard).
- **Strength adds nothing to a throw.** Fine for shuriken and senbon (aim is everything); heavier
  thrown weapons (a large shuriken, a thrown axe) could take a share of strength.

**Proposed direction.**

- Armour costs breath first and speed a little, eased by stamina and strength.
- Each weapon class mixes the body its own way (speed for light blades, strength for heavy).
- Heavy weapons ask for strength, or punish a wielder who lacks it.

### Content review: summons' and companions' techniques (to review ?)

Read from both packs' contracts and companion kinds (`ContractDef` summons' `techniqueIds`,
`CompanionKindDef.techniques`). Neither is checked against anything about the creature.

**What the game does today.**

- **Companions** know a kind's techniques by **bond stage** alone (`knowsTechnique` in
  `game/companions/arts.ts`), and a `handler` one once a clinic teaches it. Nothing reads the
  animal's art grade, its body, its age or its size: a pup too young to fight still "knows"
  them the day the bond opens them.
- **Summons** fight with a fixed list. No `canPerform`, no rank against grade, no `needs`.
  A summon's nature need is also not checked (Gamabunta's water gun asks no nature; the
  reanimated Second's water dragon does, and nothing checks it).
- No technique anywhere can ask for strength, speed, stamina or size (see the techniques
  review above), so the body never enters it either.

**Companions.** Every kind's techniques are E–D taijutsu (fang rush, flanking bite, hamstring,
baying howl) or D genjutsu (the mist fox), plus one C (the thunder kite's dive). The ranks are
modest and fit a beast partner's skill grade, so they are not wrong today. Problems:

- **The same three moves for every dog-like kind** (ninken, stray, kennel, sand hound, desert
  fox, wolf), in both packs. A desert fox and a war dog bite the same way. Each kind's body
  should give it a move of its own: a wolf's pack hamstring (it has one), a fox's quickness, a
  big dog's weight to bowl a foe over.
- **Body-shaped moves with no body behind them.** A flanking bite or hamstring works by speed; a
  takedown (if added) by weight. With a body need, these should ask the animal's grown body
  (`CompanionBody`) and its size, not the bond, so a pup grows into them.
- **Bond gates trust, not ability.** Keep the bond as what opens the _order_, and the body and
  skill grade as what makes the move possible: a close bond with a pup gives a pup's bite.
- **The thunder kite's dive is C on a chick.** Fine if it's read as the grown bird's move; it
  should wait for the body to grow (speed, size) rather than the bond alone.

**Summons.** Ranks against the summon's own art grade (from its stats):

| Summon                   | Art grade    | Technique                 | Rank | Fits?                      |
| ------------------------ | ------------ | ------------------------- | ---- | -------------------------- |
| Gamakichi                | ninjutsu D   | oil bullet                | E    | yes                        |
| Gamaken                  | taijutsu C   | jitte strike              | C    | yes                        |
| Gamahiro                 | taijutsu C   | twin blades               | B    | a grade over (?)           |
| Gamabunta                | ninjutsu A   | water gun                 | A    | yes; no nature need        |
| Bull (ninken)            | taijutsu C   | ninken hold (pin)         | D    | yes                        |
| Great snake              | taijutsu C   | coil, strike              | D    | yes                        |
| Reanimated First         | ninjutsu A   | Deep Forest               | S    | a grade over (canon, fine) |
| Human Path               | ninjutsu A   | soul removal              | S    | a grade over (canon, fine) |
| Doki                     | B / C        | spirit eating, blow       | B, C | yes                        |
| Katsuyu (the split slug) | ninjutsu B   | acid slime                | B    | yes                        |
| Kakuzu's masks           | ninjutsu A   | their element's technique | A, B | yes                        |
| Kiln newt / salamander   | ninjutsu D/C | ember spit                | E    | yes                        |
| Kiln mother              | B            | kiln breath, coal crush   | B, D | yes                        |
| Undercroft rat           | taijutsu E   | rat bite                  | E    | yes                        |

Ranks mostly fit. What's missing is the body:

- **A summon's size should drive its moves.** Gamabunta and the kiln mother are huge, and their
  blows should be the weight of a huge body (the size rules already exist, `rules/size.ts`), but
  summons carry only `healthScale`, no `size` (noted in the companions/summons stats review).
  Once they have a size, a crushing blow or a coil should ask for it (a newt can't coil a
  person), and a huge body's blow reaches mid on its own.
- **Gamahiro's twin blades are B on a C body.** Either raise its taijutsu (it is a sword
  fighter) or lower the move; kenjutsu would be the honest art for a sword.
- **Nature needs aren't checked on summons.** Either check them like a person's, or say a
  summon's element is its kind's (a toad's water) and give it a `nature`.
- **S techniques on A users** (the First's Deep Forest, the Human Path) are canon and read as
  "unstable until their grade catches up" for a person; summons have no such rule. Either let
  it stand as canon, or raise their ninjutsu to S where the fan pack means them to be at full
  strength.

**Proposed direction.**

- One rule for every body that fights: a technique's `needs` (nature, control, and the proposed
  body needs: strength, speed, size) are checked against whoever performs it, a person, a
  companion or a summon. A creature that can't meet them doesn't play it.
- Companions: bond opens the order; the grown body and skill grade make the move possible.
- Give each companion kind one move its body suggests, in both packs, before adding more shared
  ones.
- Give summons a `size` and, where they have an element, a `nature`; then check their lists.

### Content review: puppets' techniques (to review ?)

Read from the fan pack's puppets (`PuppetDef`, `duelists/suna/puppetArts.ts`), the original
pack's lantern doll, and the shared mechanisms a built puppet is fitted with
(`PUPPET_PART_TECHNIQUES`, `content/shared/puppetry.ts`).

**What the game does today.**

- A puppet's techniques are a fixed list (an authored puppet) or the mechanisms in its slots (a
  built one). Nothing checks them against the frame: any mechanism goes in any frame's slot
  (`PuppetPartDef` has no fit), and an authored puppet's list is never checked by rank.
- In the fight, the puppet's arts and speed are capped at its master's chakra control
  (`drivenAttributes`); strength, stamina and size are the frame's. So the master's control
  is the only "need" there is, and it is a cap, not a gate.
- The only `needs` written are `weapon: 'blade'` (every kenjutsu one), which a puppet always
  meets.

**Authored puppets.** Rank against the puppet's own art grade:

| Puppet                  | Art grade  | Techniques                                  | Fits?                    |
| ----------------------- | ---------- | ------------------------------------------- | ------------------------ |
| Karasu                  | kenjutsu B | hidden blades B, poison needle volley B     | yes                      |
| Kuroari                 | kenjutsu B | black ant capture B (a pin)                 | yes; but see below       |
| Father / Mother         | kenjutsu A | crush A, blades B / needles B               | yes                      |
| Hiruko (worn)           | kenjutsu A | tail A, shell A (a substitution), needles B | yes; the shell, below    |
| Third Kazekage          | ninjutsu S | iron sand drizzle S, spikes A, assault A    | yes (Sasori's control S) |
| Workshop doll           | kenjutsu C | hidden blades B                             | a grade over             |
| Lantern doll (original) | kenjutsu D | lantern hook D                              | yes                      |

Problems:

- **A capture is the body's work, filed under the art.** Kuroari's capture and the mechanism
  Capture Belly are pins that hold a person inside the puppet. What breaks a pin is read
  against its art (`conditionResist`), so a strong foe breaks a kenjutsu hold on the art, never
  on the frame's strength or its size. A capture should be held by the frame (its strength
  and size) and asked of a frame big enough to hold someone.
- **Hiruko's shell is a substitution that needs a blade.** It is armour the puppet is, not a
  swap and not a blade art. The `worn` rule already takes the blows aimed at Sasori; the shell
  technique should be a guard or a tough body, without the blade need.
- **The workshop doll's hidden blades are a grade over its art.** Raise its kenjutsu to B or
  give it a C blade.
- **Its own perception is dead data.** The Third Kazekage puppet is written with perception B,
  but a puppet sees with its master's eyes (noted in the puppets review). Drop it or use it.
- **Iron sand is checked only through `dust`.** Fine: the puppet carries `dust: 'iron-sand'`;
  it just has no `needs` saying so, which is how every dust technique works today.

**Built puppets (mechanisms).**

| Mechanism     | Art      | Rank | What it should ask of the frame                        |
| ------------- | -------- | ---- | ------------------------------------------------------ |
| Wrist blades  | kenjutsu | D    | nothing special                                        |
| Needle volley | kenjutsu | C    | room in the chest (a light doll's hollow body has it)  |
| Venom needles | kenjutsu | C    | as the volley                                          |
| Ram fists     | taijutsu | D    | a frame strong enough to drive them (heavy, fighter)   |
| Capture belly | taijutsu | C    | a big, strong frame (heavy, shell), never a light doll |
| Guard plates  | taijutsu | C    | weight to carry the plates; costs the frame speed      |
| Smoke vent    | taijutsu | C    | nothing special                                        |

Problems:

- **Any mechanism fits any frame.** A light doll (strength D, hollow) can take a capture belly
  that shuts round a grown person, or ram fists of lead-weighted oak. The frame's body should
  decide which mechanisms fit, or how well they work.
- **The mechanism's force is the frame's art.** Ram fists are "driven by a spring": their power
  is the mechanism's and the frame's strength, not the master's taijutsu. Today they hit by the
  frame's taijutsu capped at the master's control, so a weak master's ram fists are weak
  springs. Arguably right for aim (the threads place the blow) and wrong for force.
- **Guard plates cost nothing to carry.** Plates should weigh: a little speed off the frame, as
  armour costs a wearer.
- **Mechanisms are taijutsu C on frames whose taijutsu is D.** The light doll's taijutsu D
  makes its C mechanisms a grade over. Either fine (the mechanism does the work), which argues
  for the force point above, or the doll shouldn't take them.

**Proposed direction.**

- Give `PuppetPartDef` a fit: the least frame body (strength, size) a mechanism needs, and
  whether it takes room (a hollow body for needles, a belly for a capture). Bench checks in
  `validatePuppetry.ts` that each mechanism fits some frame a craft grade can build.
- Captures held by the frame's strength and size, not the art alone (the same body need
  proposed for techniques).
- A mechanism's force from the frame and the materials (`builtValue`), its aim from the master's
  threads. The control cap stays on speed and aim.
- Guard plates weigh on the frame like armour.
- Fix the workshop doll's grade, Hiruko's shell and the dead perception.

### Content review: clones' bodies (to review ?)

Read from the engine (`rules/verbs/cloneKinds.ts`, `rules/verbs/clones.ts`,
`rules/shadowClones.ts`, `engines/plan/clones.ts`, `engines/plan/shadows.ts`). Clones have no
content of their own: their body is read from the maker. The plan for what clones should be is
`docs/design/clones-and-elements-plan.md`; this is only what their bodies are today.

**Two kinds of clone, two kinds of body.**

- **Crowd clones** (illusion and every elemental kind, and shadow clones past the fighting few)
  have **no body**. They are a count beside the maker. When the maker attacks, solid ones join in
  with one blow: the maker's own strike × the kind's `blow` (0.2 to 0.35). Hits on them are a
  roll (`sturdy`: earth 50%, the rest 0), never their toughness against the hit's force.
- **Shadow clones that fight** are a **full copy** of the maker's fighter as it stands at the
  moment of casting (`copyOf`): attributes, current health and breath, size, gear, pouch, perks,
  traits, provisions, and any condition on them. Only chakra is split. They pop at the first hit.

**Problems.**

- **A crowd clone's blow is not physical** (`physical: false` in `cloneFollowUp`), so armour and
  a guard's physical defence don't meet it, though it is a fist or a thrown blade. A solid clone's
  blow should be a body's blow, met as one.
- **A crowd clone's blow ignores the clone's substance.** An earth clone and a wind clone hit at
  nearly the same share of the maker's strike; weight (earth) and speed (wind, lightning) don't
  enter it. The clones plan wants them as copies of the maker's body (never stronger or faster)
  with the substance deciding everything else.
- **Earth's toughness is a coin flip**, not a body: a jab and a jōnin's full blow have the same
  50% chance to leave it standing. The clones plan's force threshold (like `stopsCloser`) would
  make it a body.
- **Crowd clones never tire, and never spend breath** for their blows. Kept on purpose in the
  clones plan (?), but it should be a decision, not an accident.
- **A shadow clone copies the maker as they are, not as they're made.** A winded or wounded maker
  makes winded or wounded clones (fine, it's a share of them); but they also copy:
  - **The pouch.** Each clone carries the maker's tools, and what a clone throws never comes off
    the maker's count, so clones are free shuriken (to check ?).
  - **Conditions.** A sealed or dazed maker makes sealed or dazed clones; a pinned maker can't cast
    anyway. Probably right, but unstated.
  - **Power-ups.** If an empower or an open Gate lives on the fighter when the clone is made, the
    clone copies the lifted body without paying the toll (to check ?: where boosts are held).
- **Shadow clones hit as hard as the maker**, with the maker's strength. That is canon (a shadow
  clone is a real body), and the clones plan keeps it; only the chakra split pays for it.

**Proposed direction.**

- One body for every solid clone: the maker's strength, speed and stamina (never more), with the
  substance setting toughness (a force threshold), weight and what happens when it breaks, as
  the clones plan proposes. Its blows are physical.
- Decide whether clones tire (crowd and shadow alike) and write it down.
- A shadow clone copies the body and kit but **not** the pouch's count (or spends from the
  maker's), and pays its own toll for any power-up it carries, or is made without it.
- A bench: clones of each kind beside an equal maker must not turn an equal fight, and a shadow
  clone of a maker with a Gate open must not be a free Gate.

### Content review: shadow clones' techniques (to review ?)

Read from both packs: every technique that makes clones or says it uses them. Three questions:
what making a shadow clone asks, what a shadow clone can then do, and what the techniques
that use clones ask.

**How a technique becomes a shadow clone today.** By shape, not by name (`cloneKindFor`,
`makesShadows`): a technique whose clone effect is solid, of no element and with no named kind,
and which doesn't also wound, makes shadow clones that fight as full copies of the maker.

**Making them.**

| Technique                          | Rank | Asks               | Makes             |
| ---------------------------------- | ---- | ------------------ | ----------------- |
| Shadow Clone                       | D    | reserves 8         | shadow            |
| Multiple Shadow Clone              | A    | reserves 18        | shadow            |
| Lantern Shades (original)          | D    | reserves 8         | shadow            |
| Thousand Lantern Shades (original) | A    | reserves 16        | shadow            |
| Wood Clone                         | A    | nothing            | shadow            |
| Snake Clone                        | C    | nothing            | shadow (by shape) |
| Beast Human Clone (Inuzuka)        | D    | the clan           | shadow (by shape) |
| Clone Great Explosion              | A    | nothing            | shadow, named     |
| Earth Shadow Clone                 | B    | earth, reserves 12 | earth crowd       |

- **Reserves is the right need**, and the price (a tenth of the tank per body, then the split) is
  the real lock. No body need is wanted: a shadow clone is a share of you, so it brings your
  body, whatever it is.
- **Shadow by accident.** Snake Clone (snakes in your shape) and Beast Human Clone (your ninken
  in your shape) are solid, of no element, so they become full copies of the maker, with the
  maker's body and every technique. A ninken wearing your face shouldn't cast your Rasengan, and
  a heap of snakes shouldn't hit with your strength. They need a kind of their own (or the
  `illusion`/crowd shape) so they don't count as shadow clones.
- **Wood Clone asks nothing.** No nature, no clan, no reserves: anyone may learn an A shadow
  clone that costs nothing to qualify for. It should ask what wood release asks (the bloodline,
  or earth and water) and reserves like Multiple Shadow Clone.
- **Earth Shadow Clone isn't a shadow clone** (it has an element, so it's an earth crowd). Fine
  by the rules, but its name promises the full copy; rename or decide.
- **Kinds that don't exist yet are borrowed.** Sand Clone is earth (should be the dust system's
  sand), Ink Clone water, Clay Clone earth. Noted in the clones plan's "later" list.

**What a shadow clone can do.** It gets every technique its maker has but the ones that make
shadow clones (`copyOf`). So a clone casts Rasengan, a Gate opening, a summoning, a technique
that itself "uses clones" (a clone's Uzumaki Combo). Nothing stops a clone from:

- **Opening a ladder step** (a Gate, Sage Mode) the maker hasn't paid for; its toll would fall on
  a body that pops at the first hit anyway, so the price is never really paid (to check ?).
- **Summoning.** A contract is the maker's; a clone calling a toad is canon (Naruto did), but
  the blood or offering and the upkeep should be the maker's.
- **Using the pouch** (noted in the clones' bodies review).

**Techniques that use clones without making them.** These say "a crowd of shadow clones" in their
text but are plain damage, areas or dazes, with no clone effect and no need beyond reserves:

| Technique                                              | Rank | Art      | Problem                                                      |
| ------------------------------------------------------ | ---- | -------- | ------------------------------------------------------------ |
| Uzumaki Combo, Two Thousand Combo, Naruto Region Combo | B/A  | nin/tai  | kicks by clones scale on ninjutsu; Region Combo costs breath |
| All Directions Shuriken, Shuriken Shadow Clone         | A    | ninjutsu | thrown steel scaling on ninjutsu, no pouch spent             |
| Harem, Reverse Harem                                   | A/D  | ninjutsu | a daze and confuse; clones only in the text                  |
| Spiralling Serial Spheres, Ultra-Many Serial Spheres   | A    | ninjutsu | need Rasengan and clones, ask only control B                 |
| Big Ball Rasenshuriken                                 | S    | ninjutsu | needs clones to shape it; asks only wind                     |
| Iron Mountain Leaning (Aburame)                        | C    | taijutsu | an insect clone, no hive cost                                |
| Five Release Great Combo                               | B    | ninjutsu | five elements, asks no nature                                |

- **No technique can ask "knows Shadow Clone"** or "has clones standing". A genin who never
  learned Shadow Clone can learn the Uzumaki Combo. A `needs: { technique }` (a prerequisite
  technique, which canon has everywhere: Rasengan before its variants) would cover all of these.
- **The clones' bodies don't enter it.** A combo of clones kicking is the maker's body times the
  clones: it should scale on taijutsu and strength (and the number of bodies), not ninjutsu,
  and cost the chakra of the bodies made, not a flat cost.
- **Thrown steel from clones spends nothing.** All Directions Shuriken should spend shuriken (or
  be the clones' own, made of chakra, and say so).

**The original pack** has the two shadow techniques (Lantern Shades, Thousand Lantern Shades)
and nothing that builds on them: no combo, no thrown ring, no shaped technique. If shadow clones
are worth a family in the fan pack, the original pack wants a few techniques that use its shades
(in the same terms: a prerequisite, a body-scaled combo).

**Proposed direction.**

- Shadow clones only from techniques that say so (a `kind: 'shadow'` written, not read from
  shape), so snake, beast and wood clones are what their text says.
- A prerequisite need (`needs.technique`): combos ask for Shadow Clone, sphere variants for
  Rasengan, the Rasenshuriken for both.
- Clone combos scale on the maker's body and art, by bodies made, paid in the bodies' chakra.
- A shadow clone may not open a ladder step or pay a contract's price on its maker's behalf
  without the maker paying it (to decide).
- A few original-pack techniques that build on Lantern Shades.

### Content review: summons' bodies against their size (to review ?)

Read from both packs' contracts (`ContractDef` summons). The size rules are `rules/size.ts`
(small, human, large, huge: health ×0.85 / 1 / 1.3 / 1.7, toughness, how often it slips, how
hard it is to stop, a step's weight, a huge body's fists reaching mid, a bigger body hitting a
smaller one harder).

**What the game does today.** A summon has `stats` and a `healthScale`, and **no size**. The
health scale makes it hard to kill; nothing else about its bulk reaches the fight. Gamabunta is
a person with five times the health: he slips like a person, a hold-off stops him like a person,
his fists don't reach mid, and he hits a genin no harder for being a mountain.

**Each summon read as a body** (the size is what its description says; none is written):

| Summon                    | Health × | Str / Spd / Sta | Size it reads as | Notes                                                |
| ------------------------- | -------- | --------------- | ---------------- | ---------------------------------------------------- |
| Gamakichi                 | 0.5      | E / D / D       | small            | fine                                                 |
| Fukasaku, Shima (perch)   | 0.4      | E / C / D       | small            | fine; perching should require small                  |
| Pakkun                    | 0.4      | E / D / D       | small            | a pug: speed E by real animals, "swift" by trait     |
| Kiln newt, undercroft rat | 0.5      | E / C / E–D     | small            | fine (a dog-sized rat is small beside a person)      |
| Reanimated First, Second  | 1        | B / B–A / A     | human            | fine                                                 |
| Six Paths                 | 1        | B / B / B       | human            | fine                                                 |
| Kakuzu's masks            | 0.8      | C / C / B       | human            | fine                                                 |
| Bull                      | 1.6      | C / C / C       | large            | a big dog weaker than many chūnin; strength B        |
| Ember salamander          | 1.6      | A / D / B       | large            | fine ("as big as an ox")                             |
| Doki (×3)                 | 1.6      | A / D / A       | large            | fine                                                 |
| Clay bird (mount)         | 1.5      | C / A / C       | large            | fine; clay, it carries rather than fights            |
| Great snake               | 2.5      | A / C / B       | huge             | "thick as a tree"                                    |
| Gamaken (mount)           | 3        | S / E / A       | huge             | fine                                                 |
| Gamahiro (mount)          | 3.5      | S / D / A       | huge             | text says "quick to draw"; speed D (a draw is skill) |
| Katsuyu                   | 4        | A / E / S       | huge             | strength S would fit her bulk                        |
| Kiln mother               | 4        | S / E / A       | huge             | fine                                                 |
| Gamabunta (mount)         | 5        | S (52) / C / S  | huge, and more   | the biggest body in the game, one step with Gamaken  |

The bodies mostly fit their bulk: small summons are weak and quick, huge ones strong, slow and
hardy. The problems are in what's missing.

**Problems.**

- **No size, so the size rules never apply.** Every large and huge summon should carry its size:
  slipping less, harder to stop with a hold-off, its weight in a step, and a huge one's blow
  reaching mid and hitting a smaller body harder.
- **Size and health scale would count twice.** The engine already scales health by size
  (`plan/sizing.ts`); a huge summon with `healthScale` 5 and `size: 'huge'` would have 8.5. Decide
  one source: size gives the health of an ordinary body that big, and `healthScale` only what a
  creature adds beyond it (a slug's mass, a toad boss's hide).
- **Huge is one step for everything past an ox.** Gamaken (3×) and Gamabunta (5×) are the same
  size to the rules, as is a snake as thick as a tree. A "colossal" step (or more of huge's
  advantages scaling with the health) would separate a boss summon, and later a tailed beast,
  from a big toad.
- **Strength by size isn't a rule.** Under the real-animals decision, a creature's strength
  should follow its size first (small E–D, large B–A, huge S), with chakra on top. Bull (large, C)
  is the one below it; Katsuyu (huge, A) is just under.
- **Perch and mount have no size check.** A perch summon must be small (it sits on a shoulder),
  and a mount large or bigger (it carries its caller). Validation could ask both.
- **Pakkun's speed** is D for a pug; real animals says E, with `swift` doing the work (it's the
  nose he's summoned for).

**Proposed direction.**

- Give every summon a `size`, validated against perch (small) and mount (large or bigger).
- One health rule: size sets a body's health, `healthScale` only the extra a creature has beyond
  its size (rename it to say so), with a migration of the numbers so nothing changes by accident.
- Consider a step above huge for boss summons and beasts.
- Creature strength follows size (a validation band per size), then chakra lifts it.
- Fix Bull's strength and Pakkun's speed; leave the rest.

### Content review: companions' bodies against their size (to review ?)

Read from both packs' companion kinds (`CompanionKindDef.body.adult`, `healthScale`). The size
rules are `rules/size.ts` (small, human, large, huge). Real animals is the decided reading,
with chakra beasts allowed past it.

**What the game does today.** A companion has a grown body (strength, speed, stamina,
perception, `systems/companions/growth.ts`) and a `healthScale`, and **no size**, like summons.
Its health is the kind's scale of a human's (`maxHealthOf`), the same for a half-grown pup as
for an adult (to check ?: a pup too young doesn't fight, but one nearly grown fights at full
health).

| Kind                 | Health × | Str / Spd / Sta / Per | Real animal                  | Size it reads as |
| -------------------- | -------- | --------------------- | ---------------------------- | ---------------- |
| Ninken, kennel hound | 0.6      | D–E / C / C / C       | a working dog, 25–35 kg      | small            |
| Stray hound          | 0.6      | E / C / D / C         | a street dog                 | small            |
| Sand hound           | 0.6      | D / C / D / C         | a sighthound, bred to run    | small            |
| Forest wolf          | 0.8      | D / C / C / C         | a grey wolf, 40–50 kg        | small            |
| Mist fox             | 0.5      | E / C / D / C         | a red fox, 5–7 kg            | tiny             |
| Desert fox           | 0.4      | E / C / D / C         | a fennec or sand fox, 1–3 kg | tiny             |
| Thunder kite         | 0.6      | E / C / D / C         | a raptor, 1–2 kg             | tiny             |

**Problems.**

- **No size, so the size rules never apply.** A dog should slip more and stop a hold-off's shot
  less well than a person, and take a bigger body's blows harder. Today only its health says
  it's smaller.
- **The table has no "tiny".** A fox or a kite is far smaller than a dog, but small is the
  smallest step (health ×0.85). Foxes and kites need a step below it, or their scale to stay the
  only health rule. And the same double count as summons: size and `healthScale` must not both
  multiply health.
- **Health doesn't follow size.** A 2 kg kite (0.6) is as sturdy as a 30 kg hound (0.6), and a
  fennec (0.4) nearly as sturdy as a fox (0.5). Order them by mass: wolf, hounds, fox, then the
  kite and the fennec.
- **Strength ignores size.** A fennec and a kite have strength 6, above an ordinary person's 5.
  By real animals, a tiny body's strength is near nothing (E, low single figures); a wolf, a
  little under a fit man but with a bite; working dogs, ordinary.
- **Speed is one band for all.** Every kind is C (13 to 18). Real dogs outrun any human sprinter,
  a sighthound by far, and a raptor's stoop is the fastest thing in the sky. With speed born and
  below S an edge, not a blitz, the order matters more than the grade: sighthound and kite
  quickest (B, or A for the kite's dive), wolf and dogs next (B–C), foxes quick over a short
  dash (C).
- **Stamina misses the wolf.** "Hard to tire" and C, the same as a kennel dog. Wolves and working
  dogs trot all day: wolf A, working and sand hounds B, foxes C, the kite D (it soars, it doesn't
  run).
- **Perception undersells the nose.** A ninken's nose is why it's on the team, and its perception
  is C (18), level with a kite's eyes. Perception is one stat for every sense, so a dog's should
  be high (A) as a tracker, a kite's for its eyes, and the sand hound's (13) shouldn't be the
  lowest of the hounds for a breed that hunts by sight and nose on open sand.
- **Two packs, same numbers.** Fine: these are real animals of the same world.

**Proposed direction.**

- Give companion kinds a `size`, and add a `tiny` step for foxes, birds and anything a person can
  carry, under the same one health rule proposed for summons (size first, the scale only for what
  a creature adds).
- Health ordered by mass; strength by size (tiny near nothing, small E–D).
- Speed and stamina by the animal: hounds and wolves quicker and far more tireless than people,
  the kite the quickest of all in a dive.
- Perception as the sense they're kept for: noses for hounds, eyes for the kite.
- A half-grown companion's health grows with its body (to check how it is now).
- Benches: a grown wolf beside a fresh genin should help, not win the fight for them; the
  retinue rule ("a real advantage, never balanced away") stays.

### Content review: bestiary animals' bodies against their size (to review ?)

Read from the shared bestiary (`content/shared/bestiary/`: wild, desert, chakra beasts) and each
pack's own animals, 41 in all. The bodies themselves were reviewed above (bestiary animals);
this is only how they stand against their **size** (`rules/size.ts`) and `healthScale`.

**What the game does today.** Only four animals have a size, all chakra beasts: the moss-backed
bear and the sand-sea turtle (huge), the marsh and dune serpents (large). Every other animal is
`human`, its bulk said only by `healthScale` (0.3 to 1.7). No animal is `small`.

**Two health rules side by side.** The four sized beasts have `healthScale` 1 and take their
health from size (large ×1.3, huge ×1.7). Every plain animal takes it from `healthScale` alone.
So the huge moss-backed bear (×1.7 by size) is no sturdier than the plain old cave bear (×1.7 by
scale, `human`), and is the weaker of the two besides (noted above). The chakra beasts already
follow the "size first" rule proposed for summons and companions; the plain animals don't.

| Animal                                                     | Size now | Health × | Str     | Size it reads as        |
| ---------------------------------------------------------- | -------- | -------- | ------- | ----------------------- |
| hornets, bell-nest wasps, lantern moths, storm gulls       | human    | 0.3–0.5  | E (1–3) | a swarm (below)         |
| marsh viper, sand viper, echo shrike                       | human    | 0.3      | E       | tiny                    |
| mountain eagle, thunder kite, owl, tanuki, macaque, fox    | human    | 0.5–0.7  | E       | tiny to small           |
| moray, ink squid, glass scorpion, mist toad, lightning eel | human    | 0.5–0.6  | D       | small (a scorpion tiny) |
| wild dog, guard dog, hounds, grey wolf, hyena              | human    | 0.6–0.7  | E–D     | small                   |
| wolf pack leader, wild boar, centipede, crabs, serow       | human    | 0.8–0.9  | D–C     | small to human          |
| giant salamander, reef shark, ember-tusk boar, lion        | human    | 1.1–1.3  | D–C     | large                   |
| forest tiger, ash-fell bear, ash-wood boar                 | human    | 1.4      | C       | large                   |
| old cave bear                                              | human    | 1.7      | A       | large                   |
| marsh serpent, dune serpent (beasts)                       | large    | 1        | C       | large                   |
| moss-backed bear, sand-sea turtle (beasts)                 | huge     | 1        | B       | huge                    |

**Problems.**

- **Big animals are human-sized to the rules.** Bears, big cats, the shark, the salamander and
  the big boars should be `large`: harder to stop with a hold-off, slipping less, leaning their
  weight into a charge and hitting a person harder. That's what makes a bear a bear in a fight.
- **Small animals are human-sized too.** A viper or a fox slips no better than a person, and a
  kunai stops a charging wolf no more easily than a man. `small` (and the `tiny` step proposed in
  the companions review) would make them hard to hit and easy to kill, as in life.
- **Swarms are one body.** Hornets, wasps, moths and gulls are a single fighter with low health.
  A swarm is many tiny bodies: it should be hard to hit with a blade, torn up by an area or fire,
  and hardly hurt by a fist. The hive rules (`rules/swarms.ts`) already think this way for a
  host's insects; a wild swarm could be a hive with no host, or a size of its own.
- **Strength by size.** Once sizes are set, the strength bands proposed for creatures (tiny near
  nothing, small E–D, large B–A, huge S) catch what's off: the serpents (large, C) and the
  moss-backed bear and turtle (huge, B) are weak for their size; the tiger, boars and ash-fell
  bear (large, C) too.
- **Chakra beasts are already on the right rule, at the wrong numbers.** They set size and leave
  the scale at 1, but sit at the bottom of their size's strength; once plain animals rise, they
  must rise above them.

**Proposed direction.**

- Every animal gets a size; plain animals move their bulk from `healthScale` to size, keeping
  only what an animal adds beyond its size in the scale (the same one rule as summons and
  companions), with a migration that checks no fight changes by accident before the bodies move.
- A `tiny` step, shared with companions, for snakes, birds, foxes and the like.
- Swarms as their own thing (a hive without a host, or a `swarm` size): blades and fists do
  little, areas and fire a lot.
- Strength bands by size for creatures, then chakra beasts above their plain kin.
- Re-set danger once size and bodies move (the bestiary bench).

### Content review: chakra beasts' bodies against their size (to review ?)

Read from `content/shared/bestiary/chakraBeasts.ts` and `chakraBeastsWater.ts` (18 beasts, every
pack takes them), against `docs/design/chakra-beasts-plan.md`'s three tiers (**touched**: one
trick; **changed**: an element; **elder**: the only one of its kind) and the decided scale: real
animals, with chakra users lifted beyond their ordinary kin from about C/B.

| Beast (tier)                | Size  | Health × | Str / Spd / Sta | Plain kin, same reading     | Reads as       |
| --------------------------- | ----- | -------- | --------------- | --------------------------- | -------------- |
| Moss-backed bear (elder)    | huge  | 1        | 24 B / D / B    | old cave bear 28 A, ×1.7    | huge           |
| Sand-sea turtle (elder)     | huge  | 1        | 22 B / E / B    | none                        | huge           |
| Old owl of the pass (elder) | human | 0.7      | E / C / D       | none (eagle 4 / 20 / 8)     | tiny to small  |
| Marsh serpent (changed)     | large | 1        | 14 C / D / C    | none                        | large          |
| Dune serpent (changed)      | large | 1        | 13 C / D / D    | none                        | large          |
| Ember-tusk boar (changed)   | human | 1.2      | 15 C / D / C    | wild boar 10 / 8 / 9        | large          |
| Stone serow (changed)       | human | 0.9      | 13 C / D / C    | none                        | small to human |
| Thunder kite (changed)      | human | 0.6      | E / 20 B / D    | mountain eagle, the same 20 | tiny           |
| Tide crab (changed)         | human | 0.9      | 14 C / E / C    | shore crab, the same        | small          |
| Lightning eel (changed)     | human | 0.6      | D / D / D       | moray 8 / 10 / 8            | small          |
| Glass scorpion (changed)    | human | 0.5      | D / D / D       | none                        | tiny           |
| Mist fox (touched)          | human | 0.5      | E / C / D       | the companion fox, stronger | tiny           |
| Echo shrike (touched)       | human | 0.3      | E / C / E       | none                        | tiny           |
| Mist toad (touched)         | human | 0.6      | D / E / D       | none                        | small          |
| Ink squid (touched)         | human | 0.5      | D / D / E       | none                        | small          |
| Storm gull flock (touched)  | human | 0.5      | E / C / E       | none                        | a swarm        |
| Bell-nest wasps (touched)   | human | 0.4      | E / C / E       | hornet swarm, the same      | a swarm        |
| Lantern moths (touched)     | human | 0.3      | E / D / E       | none                        | a swarm        |

**What's right.** The tiers read in the order of danger (touched petty, changed armed, elders
deadly or elite), the big ones are on the size rule already (health from size, scale left at 1),
and what they lack (low intellect, no reads) is what lets a chakra user beat them.

**Problems.**

- **Chakra doesn't lift the body.** The plan says a changed animal sits above its plain kin, as
  a chakra user sits above an ordinary person. In the numbers it mostly doesn't: the thunder kite
  is exactly the eagle (speed 20), the tide crab exactly the shore crab, the wasps exactly the
  hornets, the eel a point over the moray, and the wild mist fox weaker than the companion fox
  kit grows into. Only the ember-tusk boar is clearly above its kin.
- **The elder bear is weaker than a plain bear.** Moss-backed bear: huge, strength 24 B, health
  ×1.7 by size. Old cave bear: human-sized, strength 28 A, health ×1.7 by scale. The only one of
  its kind should dwarf any plain bear: by size (huge) and by strength (S, past a plain bear's A).
- **The elders' strength is low for huge.** Huge with strength B (bear 24, turtle 22) is a strong
  man's grade on a body the size of a bank or a dune. Under the bands proposed for creatures, huge
  is S, and an elder at the top of it.
- **The old owl is an elder with an owl's body**, which is right (its power is foresight and
  illusion, not bulk), but it should be on the size rule like the other elders: tiny or small,
  hard to hit, easy to kill once caught.
- **Big changed beasts aren't sized.** The ember-tusk boar (a boar that scorches where it beds)
  and the stone serow read as large and small-to-human; they sit at `human` with a scale.
- **Small changed beasts aren't sized either**, the same problem as the plain animals: a glass
  scorpion or the kite slips no better than a person.
- **Swarms** (gulls, wasps, moths) are one body, as with the plain hornets; the wasps already
  carry a hive (`EnemyDef.hive`), the right shape for all three.

**Proposed direction.**

- One rule for every animal: size first; a chakra beast's body is its plain kin's real body
  lifted by its tier (touched a little, changed a grade in what its element favours, an elder
  past anything of its kind).
- The moss-backed bear and the sand-sea turtle at huge S strength; consider them for the step
  above huge proposed for boss summons.
- Size the rest: the boar large, the serow human, the crab, eel, toad and squid small, the fox,
  shrike, kite, scorpion and owl tiny; swarms as hives.
- Every chakra beast checked against its kin by validation (`validateChakraBeasts.ts`): a beast
  naming a plain kin must stand above it in at least the stats its tier lifts.
- The companion kinds of the beasts' lines (`shared/beastKinds.ts`) grow into a body between
  their plain kin and the wild beast, never past it.

### Content review: puppets' bodies against their size (to review ?)

Read from the fan pack's puppets (`duelists/suna/puppetArts.ts`), the original pack's lantern
doll and the shared frames a built puppet is made on (`content/shared/puppetry.ts`). Their
stats were reviewed above (puppets); this is how they stand against **size** (`rules/size.ts`).

**What the game does today.** No puppet and no frame has a size; every one is `human` to the
rules, its bulk said only by `healthScale`. Size reaches the fight in more places than health:
toughness, slipping, a hold-off's stop, a step's weight, a huge body's reach, and whether a
technique can **lift** it (`liftable`, `rules/tags/fits.ts`).

| Puppet or frame         | Health × | Str / Spd / Sta | What it is                                      | Reads as     |
| ----------------------- | -------- | --------------- | ----------------------------------------------- | ------------ |
| Lantern doll (original) | 0.9      | D / D / D       | a street puppeteer's doll                       | small        |
| Light doll frame        | 0.8      | D / C / E       | thin limbs, a hollow body                       | human, light |
| Workshop doll           | 1        | D / C / D       | a plain fighting doll                           | human        |
| Fighter frame           | 1.1      | C / B / C       | a fighting puppet                               | human        |
| Karasu                  | 1.2      | C / B / C       | four arms, a body full of blades                | human        |
| Father, Mother          | 1        | B–C / B / C     | built to hold a child, the size of adults       | human        |
| Third Kazekage          | 1.2      | C / B / C       | a human puppet: a man's body                    | human        |
| Heavy frame             | 1.6      | B / D / B       | a heavy fighting frame                          | large        |
| Kuroari                 | 1.6      | B / D / B       | "a trap with legs": its belly shuts round a man | large        |
| Shell frame (worn)      | 2        | B / C / A       | worn over its master                            | large        |
| Hiruko (worn)           | 2        | B / C / A       | a shell Sasori lives inside                     | large        |

The bodies fit their bulk (the big ones strong, slow and hardy, the light ones quick). What's
missing is the size, and what a body of wood and steel is.

**Problems.**

- **Big puppets are human to the rules.** Kuroari and the heavy frame swallow and crush people,
  and Hiruko and the shell carry a person inside them: they're large, and a hold-off should stop
  them less, a slip come less often, and a lift (`canLift`) fail on them where it would work on a
  person. Today a throw that lifts a person lifts Kuroari.
- **A capture needs a body that can hold someone.** Kuroari's capture and the Capture Belly
  (puppets' techniques review) should ask for a large frame; with sizes on frames that's one need.
- **The light doll is lighter than its size says.** A hollow body is easy to throw and quick to
  break: `small` (or a light trait) would say it in the rules' terms, rather than health alone.
- **A puppet is not flesh, and health is the only way that shows.** Wood and steel don't bleed or
  sicken, but nothing stops a poison or a bleed taking hold of a puppet (only illusions and
  eye contact are kept off one, `fits.ts`). A size step can't say this; a `material` (or the
  existing hit types, `rules/hits.ts`: blunt breaks wood, a cut does little to steel plates, a
  poison or bleed nothing) would. Worth a line in the puppets' own plan.
- **A human puppet keeps a human's size**, which is right: the Third Kazekage puppet is a man's
  body. Its health ×1.2 is the steel and lacquer of the work.
- **Built frames have no size either**, so a craftsman can't choose to build big or small. Size
  on `PuppetFrameDef` would make the frame choice a real one (big and tough, or small and quick).

**Proposed direction.**

- A `size` on `PuppetDef` and `PuppetFrameDef` (light doll small, fighter human, heavy and shell
  large; Kuroari and Hiruko large), under the same one health rule as summons, companions and
  animals: size first, `healthScale` only for the material's toughness beyond it.
- Captures and other holding mechanisms ask for a large frame.
- What a puppet is made of decides what reaches it: no poison or bleed on wood and steel, and hit
  types meeting the material (a separate, small rule in `rules/puppets.ts`).
- Benches unchanged in intent: a puppeteer with a large puppet is a real advantage, as a retinue
  is, never balanced away.

### Content review: clones' bodies against their size (to review ?)

Short, because most of it follows from the clones' bodies review above.

- **Shadow clones copy the maker's size**, which is right: a copy of you is your size.
- **They very likely copy a growth too** (to check ?). Expansion's growth lives on the fighter
  (`empowered`, read by `sizeOf` in `rules/size.ts`), and `copyOf` doesn't drop it, so a shadow
  clone of an expanded Akimichi would be expanded without paying for it. The same question as
  Gates and other power-ups on a clone: the clone should have its maker's unchanged body, or
  pay for the change.
- **Crowd clones have no body, so no size.** Once elemental clones become bodies (the clones plan),
  they take the maker's size like shadow clones.
- **Some "clones" aren't copies of the maker.** Earth Golem and the original pack's Shrine
  Guardians are rock figures bigger than a person; Water Mirror's copy is of the **foe**; Kite Day's
  clones are kites. As clones they take the maker's body (or none). They read better as
  constructs: summon-like bodies with a size and stats of their own (a golem large and strong and
  slow), or, for Water Mirror, a copy of the foe's body.

**Proposed direction.** A clone has its maker's size and unchanged body. Anything that isn't a
copy of the maker (golems, guardians, kites, a mirror of the foe) is a construct with its own
size and body, not a clone kind.
