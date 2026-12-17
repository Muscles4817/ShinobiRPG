# Combat: plans, defences and judgement

Moved word for word from decision 16 of the old `CLAUDE.md` (the rules part is in `.claude/rules/combat-minds.md`). Each section keeps the decision's order.

## Who plans the round

**Who plans the round** is the player's choice too (`plan/whoPlans.ts`, `plan/drafting.ts`,
`docs/design/combat-ai-plan.md` Part 9): their list (every slot theirs; "Ask for a plan" fills the
empty ones), plan then edit (the mind drafts each round around the slots they set, a reason on each
drafted slot, any slot changed becoming theirs) or orders (an order to the draft and cards never to
use, the list folded away); moving up keeps every slot as theirs, and the level, order, pins and
forbids carry over with the plan (`planningMemory.ts`).

## Actions, the ready defence and where to fight

A plan is **actions** per distance, three to six by intellect grade (`slotLimit`: E–D 3, C 4, B–A 5,
S 6): techniques, tools, Search, Dispel, Evade, Brace and Gather. Defences and footwork take no slot
(`plan/readiness.ts`): each distance keeps **one defence** ready (Guard, Dodge, Dodge clear or a
substitution; never stacked: a Dodge is a choice, staying in reach or, with Dodge clear, springing
back a distance for breath, `plan/leap.ts`, where a light attack's thrower can likely follow and a
heavy one's can't; a heavy attack is easier to slip with a ready Dodge, a light one harder,
`plan/weight.ts`) that reacts on its own (a **spin**, a substitution that `spins` like Palm
Rotation, turns aside every hit and hold it meets for chakra each time (`spinCost`: less the finer
its user's control) instead of swapping out of one a round, kept ready ahead of a plain swap; only
illusions and an empty tank get past it: `plan/footwork.ts`), and a plan may say where to **fight
at**: the fighter steps towards it first (after an emergency slot), and a step still costs the turn
(`plan/stepping.ts`) and leaves them unable to set a Guard that exchange (`plan/steps.ts`).

## Foes' default plans and judgement

Foes play their default plan by priority, as the player does, as often as their judgement keeps them
to it, and instinct otherwise (`plan/judgement.ts`: intellect grade sets plan adherence, whether
they read you in the moment, how hard instinct leans on a read, and how soon they adapt); a default
plan keeps its best attack, brings a Search against a foe that hides, leads with a pure hold when
every foe outclasses its owner's best art and a teammate still has a matchup worth fighting
(`plan/roles.ts`: set them up rather than trade head-on), and a fighter makes for their home.

## When a fight is lost

A fight is lost when the player falls, as on a job; a versus bout is fought **to the last**
(`CombatSetup.toTheLast`): lost only once no one on the player's side still fights.
