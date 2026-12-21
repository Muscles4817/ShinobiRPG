import type { CombatPair, CombatSpacing, FieldLine } from '../../fieldContract';
import { RANGE_BANDS } from '../../rules/range';
import { alive } from '../../rules/body';
import { cardId } from './cards';
import { distanceBetween, facing, type FieldSpacing } from './distance';
import { groupsOf } from './groups';
import type { PlanFighter } from './state';
import { holdOffAt, holdOffChoices } from './zoning';

/**
 * The field as a screen draws it (`CombatView.spacing`): every pair across the sides still
 * standing at its distance, and the groups pressed together, read from the same distances the
 * fight is played by (`distance.ts`, `groups.ts`), so what is drawn is what is fought.
 */
export function fieldView(plan: FieldSpacing): CombatSpacing {
  const standing = plan.fighters.filter(alive);
  const foes = standing.filter((f) => f.side !== 'player');
  const pairs: CombatPair[] = standing
    .filter((f) => f.side === 'player')
    .flatMap((a) =>
      foes.map((b) => ({ a: a.id, b: b.id, band: distanceBetween(plan, a.id, b.id) })),
    );
  const groups = groupsOf(plan);
  const grouped = new Set(groups.flat());
  const apart = standing.filter((f) => !grouped.has(f.id));
  const lines = apart.flatMap((f) => linesOf(plan, f));
  return { pairs, groups: groups.map((g) => [...g]), ...(lines.length > 0 ? { lines } : {}) };
}

/** What a fighter standing apart means to do to the foe they face this round. */
function linesOf(plan: FieldSpacing, f: PlanFighter): FieldLine[] {
  const foe = facing(plan, f);
  if (!foe) return [];
  const band = distanceBetween(plan, f.id, foe.id);
  const line = (kind: FieldLine['kind']): FieldLine => ({ kind, from: f.id, to: foe.id });
  const ranged = holdOffChoices(f, band).map(cardId);
  const shoots = f.loadout[band].some((s) => ranged.includes(s.card));
  const closing =
    f.keepAt !== undefined && RANGE_BANDS.indexOf(f.keepAt) < RANGE_BANDS.indexOf(band);
  return [
    ...(shoots ? [line('open-shot')] : []),
    ...(holdOffAt(f, band) ? [line('hold-off')] : []),
    ...(closing ? [line('closing')] : []),
  ];
}
