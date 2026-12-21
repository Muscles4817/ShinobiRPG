import { useState } from 'react';

import {
  combatLog,
  noticed,
  roundAdvice,
  roundWhy,
  withoutReads,
  type BackdropId,
  type CombatOption,
  type CombatView,
  type JutsuCard,
  type ScoutingRead,
} from '@/game';

import { Chips } from '../../../components/Chips';
import { JutsuDetail } from '../../../components/JutsuDetail';
import { Pane } from '../../../layout/Pane';
import { useHoverPreview } from '../../../layout/useHoverPreview';
import { useKeys } from '../../../layout/useKeys';
import { useWideScreen } from '../../../layout/useWideScreen';

import { FightGuide } from './FightGuide';
import { FighterRead, FoeMoves } from './FighterRead';
import { FightScene } from './FightScene';
import { fightMeters, Gauges, type SightOf } from './Gauges';
import { PlanPreviewContext, type PreviewFor } from './planPreview';
import { PlansByOwner, TeamOrders } from './TeamOrders';
import { useHealthPulses } from './useHealthPulses';
import { RoundPreview } from './RoundPreview';
import { WhoPlans } from './WhoPlans';

type Pick = (option: CombatOption) => void;

interface PlanScreenProps {
  readonly view: CombatView;
  readonly reads: Readonly<Record<string, ScoutingRead>>;
  readonly onPick: Pick;
  /** A step you asked for is still being played: the table waits for it, its controls closed. */
  readonly waiting: boolean;
  /** A technique a card plays, read in full for the preview beside the table. */
  readonly techniqueOf: (techniqueId: string) => JutsuCard | null;
  /** How much of each fighter's bars you can see. */
  readonly sightOf: SightOf;
  /** Where the fight happens, for the scene's backdrop: the land, and the time of day. */
  readonly place: { readonly backdrop: BackdropId; readonly slot: string };
}

/** Where the owner of a set of cards stands: you at your distance, a teammate at theirs. */
function hereFor(view: CombatView) {
  return (owner: string) =>
    (owner ? view.combatants.find((c) => c.id === owner)?.distance : undefined) ?? view.range;
}

/** How many lines of the story so far the plan screen keeps in view. */
const RECENT_LINES = 5;

/** The story's last lines, as the log tells them. */
function LastLines({ view }: { readonly view: CombatView }) {
  const lines = combatLog(withoutReads(view.story).slice(-RECENT_LINES));
  return (
    <>
      {lines.map((line, i) =>
        line.kind === 'round' ? (
          <p key={i} className="divider">
            {line.text}
          </p>
        ) : (
          <p key={i} className="story log-line">
            {line.text} <Chips chips={line.chips} />
          </p>
        ),
      )}
    </>
  );
}

/** What your fighter noticed: of the foes as it opens, then of the round just played. */
function Noticed({ view }: { readonly view: CombatView }) {
  const reads = noticed(view);
  if (reads.length === 0) return null;
  return (
    <section className="noticed" aria-label="What you noticed">
      <h3>What you noticed</h3>
      <ul>
        {reads.map((read) => (
          <li key={read}>{read}</li>
        ))}
      </ul>
    </section>
  );
}

/**
 * How the fight has gone so far: the opening's last lines, or why the round just played went as
 * it did (`roundWhy`) and one thing to try (`roundAdvice`), with its last lines folded under it.
 */
function HowItWent({ view }: { readonly view: CombatView }) {
  const why = view.round > 1 ? roundWhy(view) : [];
  const advice = view.round > 1 ? roundAdvice(view) : null;
  if (view.story.length === 0) return null;
  if (why.length === 0) {
    return (
      <details className="how-it-went" open>
        <summary>{view.round > 1 ? 'How the last round went' : 'How it starts'}</summary>
        <Noticed view={view} />
        <LastLines view={view} />
      </details>
    );
  }
  return (
    <details className="how-it-went" open>
      <summary>Why the last round went as it did</summary>
      <ul className="round-why">
        {why.map((row) => (
          <li key={row.text}>
            {row.text} <Chips chips={row.chips} />
          </li>
        ))}
      </ul>
      <Noticed view={view} />
      {advice && <p className="round-advice">{advice}</p>}
      <details className="round-lines">
        <summary>Its last lines</summary>
        <LastLines view={view} />
      </details>
    </details>
  );
}

/** Your team's orders and, once they trust you, their cards: folded away until wanted. */
function TeamPanel({ view, onPick }: { readonly view: CombatView; readonly onPick: Pick }) {
  const orders = view.options.filter((o) => o.kind === 'order');
  if (orders.length === 0) return null;
  return (
    <details className="team-panel">
      <summary>Your team</summary>
      <TeamOrders options={orders} onPick={onPick} />
    </details>
  );
}

/** Begin the round, or try to flee: under the table on a phone, under the field on desktop. */
function BeginBar({ view, onPick }: { readonly view: CombatView; readonly onPick: Pick }) {
  const begin = view.options.find((o) => o.kind === 'continue');
  const flee = view.options.find((o) => o.kind === 'escape');
  return (
    <nav className="choices plan-go" aria-label="Begin">
      {flee && (
        <button
          type="button"
          className="choice"
          disabled={flee.disabledReason !== undefined}
          title={flee.disabledReason}
          onClick={() => {
            onPick(flee);
          }}
        >
          Try to flee
          {flee.disabledReason && <small>{flee.disabledReason}</small>}
        </button>
      )}
      {begin && (
        <button
          type="button"
          className="choice primary"
          disabled={begin.disabledReason !== undefined}
          onClick={() => {
            onPick(begin);
          }}
        >
          {begin.label}
        </button>
      )}
    </nav>
  );
}

/**
 * The card table between rounds: both sides as they stand, what the foes are about to do, and
 * your cards for each distance, opened at the one you are fighting at. Nothing here plays
 * until you begin. On a wide screen your cards, the field and the read of a fighter sit side by
 * side, so the table is in view while you set it.
 */
export function PlanScreen(props: PlanScreenProps) {
  const { view, reads, onPick, waiting, techniqueOf, sightOf, place } = props;
  const foes = view.combatants.filter((c) => c.side === 'enemy');
  const [selected, setSelected] = useState<string | null>(null);
  const pulses = useHealthPulses(view.combatants);
  const wide = useWideScreen();
  const begin = waiting
    ? undefined
    : view.options.find((o) => o.kind === 'continue' && !o.disabledReason);
  useKeys(
    {
      Enter: begin
        ? () => {
            onPick(begin);
          }
        : undefined,
    },
    wide,
  );
  const hover = useHoverPreview();
  // One of your cards pointed at is read in full where the fighter's read goes. A teammate's
  // card isn't: the sheet reads a technique in your hands.
  const cardHover = useHoverPreview();
  const previewFor: PreviewFor = (o) =>
    o.techniqueId && o.owner === undefined ? cardHover.handlersFor(o.techniqueId) : {};
  const technique = cardHover.previewId ? techniqueOf(cardHover.previewId) : null;
  const pickCard: Pick = (o) => {
    cardHover.clear();
    onPick(o);
  };
  const picked =
    view.combatants.find((c) => c.id === selected) ?? foes.find((f) => f.health > 0) ?? foes[0];
  // The read follows the pointer on a wide screen, and comes back to the one picked.
  const shown = view.combatants.find((c) => c.id === hover.previewId) ?? picked;
  const names = Object.fromEntries(view.combatants.map((c) => [c.id, c.name]));
  const plans = view.options.filter((o) => o.kind === 'plan');
  // At orders the mind plans the round, so its list folds away under your order (`WhoPlans`).
  const byOrders = view.options.some((o) => o.planning === 'order');
  const table = (
    <PlansByOwner options={plans} names={names} here={hereFor(view)} onPick={pickCard} />
  );
  const formation = (
    <FightScene
      view={view}
      backdrop={place.backdrop}
      slot={place.slot}
      selected={picked?.id ?? null}
      onSelect={setSelected}
      previewFor={hover.handlersFor}
    />
  );
  const reserves = (
    <Gauges
      fighters={view.combatants}
      pulses={pulses}
      shared={fightMeters(view)}
      sightOf={sightOf}
      lit={picked ? [picked.id] : []}
    />
  );
  const fighterRead = <FighterRead fighter={shown} read={shown ? reads[shown.id] : undefined} />;
  const cards = (
    <section className="your-cards" aria-label="Your cards">
      <WhoPlans options={view.options} onPick={pickCard} />
      {byOrders ? (
        <details className="plan-folded">
          <summary className="plan-heading">What the mind will play</summary>
          {table}
        </details>
      ) : (
        <>
          <RoundPreview view={view} />
          <h3 className="plan-heading">Your cards</h3>
          {table}
        </>
      )}
    </section>
  );
  const head = (
    <header className="scene-head plan-head">
      <div className="plan-title">
        <h1>{view.called ? `Round ${view.round}, stopped` : `Plan round ${view.round}`}</h1>
        <FightGuide />
      </div>
      {view.prompt && <p className="muted small">{view.prompt}</p>}
    </header>
  );
  if (wide) {
    return (
      <>
        {head}
        <fieldset className="plan-table" disabled={waiting}>
          <main className="page plan-screen">
            <Pane name="cards">
              <PlanPreviewContext.Provider value={previewFor}>
                {cards}
                <TeamPanel view={view} onPick={pickCard} />
              </PlanPreviewContext.Provider>
            </Pane>
            <Pane name="field">
              {formation}
              {reserves}
              <HowItWent view={view} />
              <BeginBar view={view} onPick={onPick} />
              <p className="key-note">Enter begins.</p>
            </Pane>
            <Pane name="read">
              {technique ? (
                <JutsuDetail card={technique} />
              ) : (
                <>
                  {fighterRead}
                  <FoeMoves foes={foes} field={view.combatants} />
                </>
              )}
            </Pane>
          </main>
        </fieldset>
      </>
    );
  }
  return (
    <>
      {head}
      <fieldset className="plan-table" disabled={waiting}>
        <main className="page plan-screen">
          {formation}
          {reserves}
          {fighterRead}
          <HowItWent view={view} />
          <FoeMoves foes={foes} field={view.combatants} />
          {cards}
          <TeamPanel view={view} onPick={onPick} />
        </main>
        <BeginBar view={view} onPick={onPick} />
      </fieldset>
    </>
  );
}
