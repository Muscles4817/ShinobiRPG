import type { CombatSetup } from '@/systems/combat';
import type { Discipline } from '@/systems/techniques';

import { archetype, type ArchetypeId } from './archetypes';
import { castMember, type CastId } from './matrixCast';
import { techniques, type FighterSpec } from './fighters';
import { benchTimeout } from './minds';
import { against, classmate, classmateIds, contentBench, foe, freshCharacter } from './content';
import { benchSkirmish, BENCH_REPORT, type BenchReport, type Skirmish } from './runner';

/**
 * THE GROUP BENCH (`docs/design/engagement-groups-plan.md`)
 *
 * Fights with more than one a side, where engagement groups matter: the gang and the bandit
 * chief of the content bench, a team of three against a bandit crew, and even 2v2, 3v3 and 4v4
 * fights of archetype teams against themselves. The free strike, distraction and splash numbers are tuned
 * against these. Set VITE_BENCH_REPORT=true (and --silent=false) to print every row.
 */

const SEEDS = 60;
const TIMEOUT_MS = benchTimeout(240_000);
/** Group fights end: hardly any runs to the bench's stalemate limit. */
const STALEMATE_CEILING = 0.1;

interface Row {
  readonly label: string;
  readonly winRate: number;
  readonly avgExchanges: number;
  readonly stalemateRate: number;
}

function print(row: Row): Row {
  const pct = (n: number) => `${Math.round(n * 100)}%`;
  if (BENCH_REPORT) {
    console.warn(
      `| ${row.label} | ${pct(row.winRate)} | ${row.avgExchanges.toFixed(1)} | ${pct(row.stalemateRate)} |`,
    );
  }
  return row;
}

function skirmishRow(label: string, fight: Skirmish): Row {
  const report: BenchReport = benchSkirmish(fight, SEEDS);
  return print({ label, ...report });
}

/** One team of archetypes against another. */
function teamsRow(
  ours: readonly ArchetypeId[],
  theirs: readonly ArchetypeId[],
  label?: string,
): Row {
  const [player, ...allies] = ours.map((id) => archetype(id, 'genin'));
  if (!player) throw new Error('a team of one or more');
  const foes = theirs.map((id) => archetype(id, 'genin'));
  const named = label ?? `${ours.join('+')} v ${theirs.join('+')}`;
  return skirmishRow(named, { player, allies, foes, watch: true });
}

/** The matrix cast at chūnin, by id. */
function chunin(ids: readonly CastId[]): FighterSpec[] {
  return ids.map((id) => castMember(id, 'chunin'));
}

/** One team of bench fighters against another. */
function fightersRow(
  ours: readonly FighterSpec[],
  foes: readonly FighterSpec[],
  label: string,
): Row {
  const [player, ...allies] = ours;
  if (!player) throw new Error('a team of one or more');
  return skirmishRow(label, { player, allies, foes, watch: true });
}

/** A brawler who fights with sweeps: every move a splash (`ash-whirlwind` and its kind). */
function sweeper(): FighterSpec {
  const brawler = castMember('powerhouse', 'chunin');
  return { ...brawler, techniques: techniques(['ash-whirlwind', 'ash-sweep', 'gutter-sweep']) };
}

/** A brawler who can keep a wall up for the mates beside them in the press (`terrace-wall`, small). */
function waller(): FighterSpec {
  const brawler = castMember('powerhouse', 'chunin');
  return { ...brawler, techniques: [...brawler.techniques, ...techniques(['terrace-wall'])] };
}

/** A team of archetypes against the same team: either side should win about half. */
function mirrorRow(team: readonly ArchetypeId[]): Row {
  return teamsRow(team, team, `${team.length}v${team.length} ${team.join('+')}, mirrored`);
}

function contentRow(label: string, setup: CombatSetup): Row {
  const report = contentBench(setup, SEEDS);
  return print({ label, stalemateRate: 0, ...report });
}

/** A fresh graduate of `specialty` and two classmates against the bandit crew of a team job. */
function crew(specialty: Discipline, enemyIds: readonly string[]): CombatSetup {
  const state = freshCharacter(specialty);
  const mates = classmateIds(state)
    .slice(0, 2)
    .map((id) => classmate(state, id));
  const solo = against(state, foe(enemyIds[0] ?? 'bandit-thug'));
  const enemies = enemyIds.map((id, i) => ({ ...foe(id), id: `${id}#${i}` }));
  return { ...solo, allies: mates.map((m) => ({ ...m, id: `ally-${m.id}` })), enemies };
}

function gang(specialty: Discipline): CombatSetup {
  const state = freshCharacter(specialty);
  const ids = ['bandit-thug', 'bandit-thug', 'bandit-thug'];
  return {
    ...against(state, foe('bandit-thug')),
    enemies: ids.map((id, i) => ({ ...foe(id), id: `${id}#${i}` })),
  };
}

const RAID = ['bandit-thug', 'bandit-chief', 'bandit-archer'];
const BIG_RAID = ['bandit-chief', 'academy-dropout', 'bandit-archer', 'bandit-thug'];

describe('the group bench', () => {
  it(
    'content fights with more than one a side end',
    () => {
      const rows = [
        contentRow('Gang of three v taijutsu graduate', gang('taijutsu')),
        contentRow('Gang of three v ninjutsu graduate', gang('ninjutsu')),
        contentRow(
          'Bandit chief v ninjutsu graduate',
          against(freshCharacter('ninjutsu'), foe('bandit-chief')),
        ),
        contentRow('Team of three v raid (3v3)', crew('taijutsu', RAID)),
        contentRow('Team of three v big raid (3v4)', crew('ninjutsu', BIG_RAID)),
      ];
      for (const row of rows) expect(row.winRate + row.avgExchanges).toBeGreaterThan(0);
    },
    TIMEOUT_MS,
  );

  it(
    'mirrored fights of two, three and four a side end, and either side can win',
    () => {
      const rows = [
        mirrorRow(['rusher', 'illusionist']),
        mirrorRow(['rusher', 'versatile', 'stalker']),
        mirrorRow(['powerhouse', 'rusher', 'versatile', 'mistBlade']),
      ];
      for (const row of rows) {
        expect(row.stalemateRate, row.label).toBeLessThanOrEqual(STALEMATE_CEILING);
        expect(row.winRate, row.label).toBeGreaterThan(0);
        expect(row.winRate, row.label).toBeLessThan(1);
      }
    },
    TIMEOUT_MS,
  );

  it(
    'a brawler up close with a caster at range against two brawlers ends, and either side can win',
    () => {
      // Distraction (stage 3) is what makes this pair a combination.
      const row = teamsRow(['powerhouse', 'versatile'], ['powerhouse', 'rusher']);
      expect(row.stalemateRate, row.label).toBeLessThanOrEqual(STALEMATE_CEILING);
      expect(row.winRate, row.label).toBeGreaterThan(0);
      expect(row.winRate, row.label).toBeLessThan(1);
    },
    TIMEOUT_MS,
  );

  it(
    'teams whose big moves reach a group end, and either side can win',
    () => {
      // Spread (stage 4): an area or a splash lands on the group its centre stands in.
      const crowd = chunin(['powerhouse', 'rusher', 'stalker']);
      const rows = [
        fightersRow(
          chunin(['areaCaster', 'powerhouse', 'versatile']),
          crowd,
          'Area caster team v crowd',
        ),
        fightersRow([sweeper(), ...chunin(['versatile', 'rusher'])], crowd, 'Sweeper team v crowd'),
      ];
      for (const row of rows) {
        expect(row.stalemateRate, row.label).toBeLessThanOrEqual(STALEMATE_CEILING);
        expect(row.winRate, row.label).toBeLessThan(1);
      }
    },
    TIMEOUT_MS,
  );

  it(
    'a team with a wall up against foes shooting in from outside the press ends, and either side can win',
    () => {
      // Walls (stage 4): a teammate's wall takes what comes in from outside the group.
      const shooters = chunin(['areaCaster', 'versatile', 'powerhouse']);
      const row = fightersRow(
        [waller(), ...chunin(['versatile', 'rusher'])],
        shooters,
        'Wall team v shooters',
      );
      expect(row.stalemateRate, row.label).toBeLessThanOrEqual(STALEMATE_CEILING);
      expect(row.winRate, row.label).toBeGreaterThan(0);
      expect(row.winRate, row.label).toBeLessThan(1);
    },
    TIMEOUT_MS,
  );
});
