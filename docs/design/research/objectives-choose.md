# Objectives choosing moves

> **Superseded (December 2026).** The owner's direction is that combat is algorithmic: fighters
> decide by playing moves out, never by a list of moves written for a goal or a moment. Proposals
> are such lists, so this approach is retired (CLAUDE.md, structural rules). What it showed still
> stands and points at the real fixes: Recover helped only because it put Gather on a shortlist
> that orders moves by the harm they do, so moves that hurt no one now (Gather, Search, Evade, a
> step back) rarely get played out at all; Survive failed because what stalling buys shows past a
> two-exchange look. The work that replaces it: a shortlist ordered by one general estimate for
> every move, a score that values chakra, breath and being able to see a foe for what they allow
> later, and an estimate at the horizon of how the race ends. `proposals.ts` goes once the
> shortlist matches what Recover gained.
>
> **Gone (21 December 2026).** With the shortlist ordered by a glance in the engine
> (`planner/search.ts`, `glanced`), removing the proposals left the planner bench where it was
> (one seed, 484 fights: foes win 46.9% with them, 46.7% without), and the two kits Recover had
> helped kept it: the illusionist 73% both ways, the sensor 59% and 55%, inside one kit's noise of
> about ten points. The thinking-foes findings (`thinking-foes-findings.md`) have the rest.

Step 5 of the objective-driven combat AI (`docs/design/combat-ai-plan.md` Parts 6, 7 and 10). Until
now the objective a fighter held only weighed how the planner scored outcomes, and only four of the
eight did anything; the moves tried came from the kit by worth and from today's hand-written rules,
whose move was the one to beat. Now an objective **proposes** the moves a fighter holding it means
to try (`engines/plan/mind/planner/proposals.ts`): they are scored beside the planner's other
candidates, and the first that can be played is the move to beat, after a held plan's next step.

Objectives are taken on one at a time, each measured before the next. One not yet taken on proposes
nothing, and its fighter keeps today's rules.

## How each is measured

The whole bench cast at chūnin, every ordered pair, two seeds, with **only the foes thinking** (the
player plays its default plan): 924 fights, run with and without the new proposals on the same
seeds. Foes thinking is what the game plays; letting only one side change shows what the change is
worth to it. One standard error of the overall rate is about 1.6 points, of a single kit's about 7.

Run locally (`VITE_BENCH_THINKING=true`), never in the pipeline.

## Recover

Proposes Gather, or a step out of reach first with a foe up close (gathering leaves you open).

| Foe             | Wins, before | Wins, with recover |
| --------------- | ------------ | ------------------ |
| **All**         | **54.3%**    | **55.4%**          |
| illusionist     | 69%          | 79%                |
| sensor          | 55%          | 67%                |
| medic           | 69%          | 71%                |
| assassin        | 43%          | 45%                |
| foresight       | 55%          | 57%                |
| trapper         | 26%          | 24%                |
| mimic           | 57%          | 55%                |
| every other kit | unchanged    | unchanged          |

What it says:

- The casters who run dry gain most, as the shadow experiment found
  (`prototypes/objectives/RESULTS.md`: a dry caster who gathers wins about six points more).
- Most kits never hold recover in a fight this short, so nothing changes for them.
- The small drops (trapper, mimic) are well inside one standard error of a single kit.

Kept. Today's resting rule (`plan/resting.ts`) stays for fighters who don't think (the test
runner's); a thinking fighter no longer defers to it.

## Survive: tried, not kept

Proposed every way of playing for time (a hold on the killer, Evade, a step back, Brace), with
today's survival judgement (`plan/survival.ts`) first as the move to beat.

| Fights                                                 | n   | Foe wins, before | Foe wins, with survive |
| ------------------------------------------------------ | --- | ---------------- | ---------------------- |
| the whole cast                                         | 924 | 55.4%            | 55.0%                  |
| every foe against the two killers (gates and assassin) | 336 | 58.0%            | 55.4%                  |

Neither is outside the noise (about ±3.8 points on the second), but both lean the wrong way. The
extra ways let the planner trade today's judgement for an alternative its two-exchange look
prefers, and the trade is no better: what a Brace or a step back buys against a killer shows only
once the gate burns out, past the horizon. Survive stays on today's rule until the planner can see
that far (a terminal estimate of the race, Part 13's open item), or until opponent prediction
(Part 5) lets it value getting clear.

## Not taken further

Find, set up with finish, escalate, control distance and wear down were to propose their moves
next. They won't: each is to come out of the general shortlist, scoring and horizon above.
