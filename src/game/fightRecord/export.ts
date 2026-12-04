import type { InspectedFighter } from '@/systems/combat';

import type { GameContext } from '../context';
import type { GameState } from '../state';
import type { FightRecord } from './state';

/**
 * The fight record as a file to download and read elsewhere (by a person, or fed to Claude):
 * one JSON document with a short guide to itself, every fighter as they began and ended, the
 * decision log with each choice's reasons, every event of the story in order, and everyone as they stood after each step.
 */

const FORMAT = 'shinobi-fight-record';
const FORMAT_VERSION = 3;

const GUIDE = [
  'A record of one fight in Shinobi RPG, kept as it was fought.',
  'fighters: everyone who stood at the start or the end, with the engine’s whole record of them at each (stats as attributes, techniques, plan, conditions, pools).',
  'decisions: every choice each fighter made, in order (versus bouts are traced; other fights may have none): round, phase ("announce" a foe’s telegraph, "turn" a move, "between" a defence changed between rounds), fighterId, source, why (the rule that chose it), card, targetId, odds (a weighted pick’s field) and reasons, never empty, each with a kind "k":',
  '  "slots": a plan’s slots at the distance it stood at, top first, down to the one that played, each "played" or why it passed (missing, out-of-reach, cannot-use, saving, not-needed, condition, no-target, preempted);',
  '  "rule": the rule alone, when nothing else was weighed; for a fighter who thinks ahead, the pick their plan of slots would make at that moment and the rule that made it (the slots reason beside it says how its slots went); the planner itself starts from what its objective proposes, which may differ, and its planner reason names that as usual;',
  '  "planner": a thinker’s look ahead: best (cards joined by >) and bestV, usual (what it would do anyway) and usualV, and how many plans it tried; the card kept is the decision’s;',
  '  "crowd": a cast weighed against a crowder up close: foe, risk (the chance its seals come apart, as the caster reckons it), options (each slotted card’s worth after its own risk, the cast first) and room (a step back’s worth);',
  '  "saving": a slot passed over to keep chakra for a finisher, with the chakra in hand;',
  '  "defence": between rounds, the defence kept at a distance changed: band, from, and every candidate’s score (the table of what meets the attacks seen, blended with how each has fared).',
  'story: every event in order, as the engine recorded it: "told" is a line of the story (whose turn, whom it names, amounts of harm or healing as chips, the defences that reacted and whose, why it went as it did); "stand" and "join" say where someone stands; "health", "pools" and "status" are changes as they happened (a health change says why, and by whom); "fall" and "leave" say who went down or left the field.',
  'steps: the fight screen after each step (each choice, or the opening): health, chakra, statuses, intents and distances.',
  'field: the rest of the fight’s state at the start and the end (distances, reads, the field, the ground).',
];

interface FighterPair {
  readonly id: string;
  readonly name: string;
  readonly side: string;
  readonly atStart: unknown;
  readonly atEnd: unknown;
}

function fightersOf(record: FightRecord): FighterPair[] {
  const start = record.start?.fighters ?? [];
  const end = record.end?.fighters ?? [];
  const ids = [...new Set([...start, ...end].map((f) => f.id))];
  const find = (list: readonly InspectedFighter[], id: string) => list.find((f) => f.id === id);
  return ids.flatMap((id) => {
    const first = find(start, id) ?? find(end, id);
    if (!first) return [];
    const { name, side } = first;
    return [
      {
        id,
        name,
        side,
        atStart: find(start, id)?.detail ?? null,
        atEnd: find(end, id)?.detail ?? null,
      },
    ];
  });
}

/** The fight record as a document, or null when no fight has been recorded. */
export function fightRecordDocument(state: GameState, ctx: GameContext): unknown {
  const record = state.fightRecord;
  if (!record) return null;
  return {
    format: FORMAT,
    version: FORMAT_VERSION,
    guide: GUIDE,
    pack: ctx.content.packId,
    engine: record.engineId,
    began: record.began,
    finished: !record.open,
    result: record.result,
    fighters: fightersOf(record),
    decisions: (record.end ?? record.start)?.decisions ?? [],
    field: { atStart: record.start?.field ?? null, atEnd: record.end?.field ?? null },
    story: record.story.map((event, n) => ({ n, ...event })),
    steps: record.steps,
  };
}

/** The record as a file: its name (the fighters and the day) and its text. */
export function fightRecordFile(
  state: GameState,
  ctx: GameContext,
): { readonly name: string; readonly text: string } | null {
  const document = fightRecordDocument(state, ctx);
  const record = state.fightRecord;
  if (!document || !record) return null;
  // Named for those who stood as it began: clones and summons come later.
  const names = (record.start?.fighters ?? [])
    .map((f) => f.name)
    .slice(0, 4)
    .join('-vs-');
  const slug =
    names
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '') || 'fight';
  return { name: `fight-${slug}.json`, text: JSON.stringify(document, null, 2) };
}
