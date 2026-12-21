# Combat: ground, distance, rows and movement

Moved word for word from decision 16 of the old `CLAUDE.md` (the rules part is in `.claude/rules/combat-reach.md`). Each section keeps the decision's order.

## Ground

A fight has a **ground** (`CombatSetup.ground`, `rules/ground.ts`: arena, forest, town, room, lake,
desert; arena when unset): the distances it has room for (a room has no far), cover for hiding, far
attacks lost among trees or walls (or, in the desert's heat haze, by everyone), elements it feeds or
starves, and footing (on a lake only water-walkers keep theirs). In a room an area catches its
user's own side.

## Distance, movement and rows

Every pair of foes keeps a **distance** of its own (`plan/distance.ts`,
`docs/design/range-per-foe-plan.md`): a pair with none stands at the fight's `range`, where everyone
starts; ask a pair with `distanceBetween` and a fighter (their distance to the foe they face, the
nearest) with `bandOf`, never `range` for one fighter's sake. Movement moves only the pairs it
concerns (`plan/pairMoves.ts`, `pairsMoved`): a step, an entry or a knock the mover and their foe
(going back, clear of every nearer foe, each of whom may keep pace; in on a guarded back-row foe,
past the front row too), a wide area its maker and whom it caught, a vast blast everyone; a summons
or shadow clone joins where its caller stands (`joinedBeside`), and a step in on a foe someone else
is fighting up close is sure. Each side stands in a front and a back **row** (`rules/rows.ts`,
placed by kit or `CombatantSetup.row`): a blow up close can't reach the back row while the front
stands; throws, longer-reach techniques and area effects can.

## Engagement groups

Everyone fighting in one patch of ground, from both sides, is a **group**
(`plan/groups.ts`, `docs/design/engagement-groups-plan.md`). A group is read from the distances,
never kept beside them: fighters still standing joined by pairs of foes standing close
(`groupsOf`). Every move is made through `withMoves`, which keeps the distances true to the groups:
inside a group every pair of foes is close (switching targets there costs nothing); a fighter
outside a group stands at one distance from everyone in it; a group holds at most three fighters a
side (`GROUP_CAP`; shadow clones crowd round their maker and take no place), and one who steps in
on a full side lands beside it, at mid, until a place opens. In each `PairMove`, `mover` is the one
who moves: a stepper, the one thrown or pulled, a body joining. A mover in a group leaves it (as
far as their move takes them, else to mid); one who comes close joins the group there and stands
from everyone outside it where the group stands. A group left with one side ends. A fight that
opens up close with a crowd, or was saved before groups, is rebuilt from its close pairs as it
starts or loads (`regrouped`). Someone the cap keeps out is told as left at the edge of the press.

Inside a group each fighter is **engaged** with the foes they trade blows with: whoever they went
in on or attacked there, and whoever attacked them there (`plan/engagement.ts`, kept as
`engaged`, let go once the pair no longer stands in one group). A fighter in a group **turns
their back** when they leave it (a step back, a step or a move towards someone outside it) or
attack someone outside their engagements; each foe engaged with them who isn't **busy** then gets
a chance (`FREE_STRIKE_CHANCE`) at the basic close blow, free, told before the move. The foe they
face as they draw back isn't turned from, so one on one nothing changes. A foe is busy while a
teammate of the turner is engaged with them too, or once someone has attacked them this exchange
(`harried`): covering fire. An engaged fighter is **distracted**: against an attack from outside
their engagements (a shot from beyond the group, a blow from someone in it they aren't trading
with) they keep only `DISTRACTED_SLIPS` of their slips (`plan/engaged.ts`, in the avoid roll). A
shadow clone's blow counts as its maker's.

Every technique declares a **spread** (`TechniqueDef.spread`), read in `plan/spread.ts`: a
`single` one reaches its target; a `splash` or an `area` the patch its centre stands on (the
target, else the foe the maker faces): their group, both sides but the maker, or out of any group
the centre and the foes standing as far from the maker as they do; a `vast` one every foe. The edge
of a splash slips it more easily (`SPLASH_SLIPS`, a scale of the avoid roll). In close quarters
any spread but a single one also catches the maker's whole side, softened.

A **wall** is a substitution raised as a barrier (`TechniqueDef.wall`, `small` or `big`). Kept
ready, it swaps its maker out of a hit as any substitution does, and it also shelters the maker's
side of their group from an attack from outside the group, never from a foe in it (`plan/walls.ts`,
asked after the target's own substitution): a small wall one teammate a round, a big wall all of
them. It meets the attack's element as the maker's own wall would, and its maker pays for it.

## Holding off, entries and screens

At mid and far a plan may **hold off** with kunai, a volley of shuriken or a wounding technique
(`plan/zoning.ts`, `rules/zoning.ts`): whoever steps in on a holder who hasn't acted yet meets that
shot instead of the step's own contest (aim against speed, areas far harder to get through, a vast
one impossible, and short of vast never certain), spending the holder's turn, and the fire is told
as the holder's (with why it worked). **A hit isn't a stop** (`plan/holdOffShot.ts`): the closer
takes a light one and keeps coming, and only a hit that took a sixth of a human body's health (more
for a bigger one, `stopsCloser` in `rules/size.ts`), held, dazed or threw them back keeps them off.
Thrown steel is aimed by the weapon art (`throwPower`), and a technique that throws steel by hand
(`rules/throws.ts`: delivery thrown, a body art, no element) hits and arrives by the throw, whatever
art it is filed under: a single blade across the far gap almost never meets someone short of a far
better thrower (`FAR_BLADE_PENALTY`); shuriken (a `volley` tool, `plan/arms.ts`: light blows each
slipped alone, and they run out) meet them far more often (`VOLLEY_AIM`), and a graduate starts with
two handfuls. A fighter making for a distance readies the charge first (an empower, clones) and goes
in with an **entry** where they have one (a technique that moves them in to strike, `isEntry` in
`plan/stepping.ts`), which meets a hold-off as a step does (`charge` in `plan/steps.ts`), unless it
is `guarded` (a body rolled into a ball): its user comes in braced and rolls on through the shot.
Clones on the closer's side (theirs or a teammate's) run ahead and may draw the shot
(`plan/screening.ts`: solid ones as often as they'd take a hit, illusions half that; an area bursts
them all), clones crowding round a fighter help their step, and a hit heavy enough tears through the
clone it strikes into its maker with half its force (`carriesThrough`).

## Blinks, starts, rushes, blasts and the far gap

A fighter with the `teleport` perk (the Flying Thunder God) blinks once a round in place of the
footwork their turn chose (a step, a move, an entry's way in), sure and spending no turn
(`plan/blink.ts`). Versus sets where a bout starts (`VERSUS_STARTS`, `CombatOpening.range`). A new
rule may be play-tested in versus before it is adopted (as these were, through a
`CombatSetup.experiments` field that is gone while nothing is on trial). Adopted from Phase B
(`docs/design/combat-ai-plan.md` Part 13b): a taijutsu fighter's step that reaches close carries a
light blow as they land (`RUSH_SCALE` of a strike, once any trap there has sprung; a ready
substitution isn't spent on it: `plan/closeQuarters.ts`, `plan/steps.ts`), and a body caught in a
wide blast may keep its feet, on the maker's art and strength against its own strength, more surely
braced or bigger (`plan/standing.ts`). A small area (no `size`) moves no one; only wide and vast
blasts throw the fight apart (`plan/blast.ts`). And the far gap is a long way (`plan/farGap.ts`): a
step between mid and far is a harder contest both ways.
