import type { CombatOption } from '@/game';

import { TechniqueCard } from '../../../components/TechniqueCard';

import { usePlanPreview } from './planPreview';

type Pick = (option: CombatOption) => void;

/**
 * A plan kept in priority order: the slotted entries first to last, each with the engine's
 * adjustments beside it. An adjustment that stands alone (move up) is a button; a set of
 * alternatives (when it plays, whom it aims at) is a picker showing the current choice.
 */

function settingsOf(adjustments: readonly CombatOption[]): [string, CombatOption[]][] {
  const named = new Map<string, CombatOption[]>();
  for (const o of adjustments) {
    const key = o.setting ?? o.label;
    named.set(key, [...(named.get(key) ?? []), o]);
  }
  return [...named.entries()];
}

function Setting({
  name,
  choices,
  entry,
  onPick,
}: {
  readonly name: string;
  readonly choices: readonly CombatOption[];
  readonly entry: CombatOption;
  readonly onPick: Pick;
}) {
  const [only] = choices;
  if (only && choices.length === 1) {
    return (
      <button
        type="button"
        className="btn ghost small plan-move"
        aria-label={`${only.label}: ${entry.label}`}
        disabled={only.disabledReason !== undefined}
        onClick={() => {
          onPick(only);
        }}
      >
        {only.label}
      </button>
    );
  }
  const current = choices.find((c) => c.selected) ?? only;
  return (
    <label className="plan-setting">
      <span>{name}</span>
      <select
        aria-label={`${name} for ${entry.label}`}
        value={current?.id}
        onChange={(event) => {
          const chosen = choices.find((c) => c.id === event.target.value);
          if (chosen) onPick(chosen);
        }}
      >
        {choices.map((c) => (
          <option key={c.id} value={c.id} disabled={c.disabledReason !== undefined}>
            {c.label}
          </option>
        ))}
      </select>
    </label>
  );
}

/**
 * How a slotted card plays, as a sentence from its current settings, in the engine's order
 * (when, then whom): "Whenever it can, at the weakest foe". Tap it to change them.
 */
function playsAs(pickers: readonly [string, CombatOption[]][]): string {
  const [when, whom] = pickers.map(([, choices]) => choices.find((c) => c.selected)?.label);
  const aim = whom ? `at the ${whom.charAt(0).toLowerCase()}${whom.slice(1)}` : '';
  return [when, aim].filter(Boolean).join(', ') || 'Choose when it plays';
}

/**
 * One slotted entry: its place, the card (tap to take it out), how it fared last round (the
 * slot trace, when there is one), what it would do if the round began now (the forecast) and
 * how it plays.
 */
function SlotRow({
  entry,
  adjustments,
  onPick,
}: {
  readonly entry: CombatOption;
  readonly adjustments: readonly CombatOption[];
  readonly onPick: Pick;
}) {
  const settings = settingsOf(adjustments);
  const buttons = settings.filter(([, choices]) => choices.length === 1);
  const pickers = settings.filter(([, choices]) => choices.length > 1);
  const preview = usePlanPreview(entry);
  return (
    <li className="plan-slot">
      <span className="plan-rank num" aria-hidden="true">
        {(entry.rank ?? 0) + 1}
      </span>
      <button
        {...preview}
        type="button"
        className="plan-card on"
        data-discipline={entry.discipline ?? 'basic'}
        aria-pressed={true}
        title="Take this card out"
        onClick={() => {
          onPick(entry);
        }}
      >
        <TechniqueCard
          row
          name={entry.label}
          detail={entry.detail}
          discipline={entry.discipline ?? 'basic'}
        />
      </button>
      {buttons.length > 0 && (
        <div className="plan-moves">
          {buttons.map(([name, choices]) => (
            <Setting key={name} name={name} choices={choices} entry={entry} onPick={onPick} />
          ))}
        </div>
      )}
      {entry.mine && (
        <p className="plan-trace plan-owned">
          <span className="badge">Yours</span> The mind drafts around it.
        </p>
      )}
      {entry.draftedWhy && (
        <p className="plan-trace plan-owned">
          <span className="badge">Drafted</span> {entry.draftedWhy}
        </p>
      )}
      {entry.note && <p className="plan-trace">{entry.note}</p>}
      {entry.forecast && <p className="plan-trace plan-forecast">{entry.forecast}</p>}
      {pickers.length > 0 && (
        <details className="plan-when">
          <summary>{playsAs(pickers)}</summary>
          <div className="plan-settings">
            {pickers.map(([name, choices]) => (
              <Setting key={name} name={name} choices={choices} entry={entry} onPick={onPick} />
            ))}
          </div>
        </details>
      )}
    </li>
  );
}

/** The slotted entries of one group, first to last, with their adjustments. */
export function PlanSlots({
  entries,
  adjustments,
  label,
  onPick,
}: {
  readonly entries: readonly CombatOption[];
  readonly adjustments: readonly CombatOption[];
  readonly label: string;
  readonly onPick: Pick;
}) {
  if (entries.length === 0) {
    return <p className="plan-empty">Nothing slotted here yet. You will improvise.</p>;
  }
  const ordered = [...entries].sort((a, b) => (a.rank ?? 0) - (b.rank ?? 0));
  return (
    <ol className="plan-order" aria-label={label}>
      {ordered.map((entry) => (
        <SlotRow
          key={entry.id}
          entry={entry}
          adjustments={adjustments.filter((a) => a.adjusts === entry.id)}
          onPick={onPick}
        />
      ))}
    </ol>
  );
}
