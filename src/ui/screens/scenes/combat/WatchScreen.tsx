import { useMemo, type ReactNode } from 'react';

import {
  fightNames,
  type FightNames,
  type CombatantView,
  type CombatOption,
  type CombatView,
  type FightBeat,
  type FightPlace,
} from '@/game';

import { Chips } from '../../../components/Chips';
import { Pane } from '../../../layout/Pane';
import { useWideScreen } from '../../../layout/useWideScreen';
import { FightStage } from './FightScene';
import { goneSince } from './stageCast';
import { fightMeters, Gauges, type SightOf } from './Gauges';
import { useBeatSounds } from './useBeatSounds';
import { usePlayback } from './usePlayback';
import { NextSteps, PlaybackBar } from './WatchControls';
import { useWatchKeys } from './watchKeys';
import type { StageStart } from './useWatching';
import { Incoming } from './Incoming';
import { beatPulses } from './useHealthPulses';

type OnPick = (option: CombatOption) => void;

interface WatchScreenProps {
  readonly view: CombatView;
  readonly beats: readonly FightBeat[];
  /** These beats haven't been watched yet: play them. */
  readonly fresh: boolean;
  /** A step you asked for is still being played: no way on until its lines arrive. */
  readonly waiting: boolean;
  readonly onPick: OnPick;
  /** The last beat has played (or been skipped to). */
  readonly onWatched: () => void;
  /** Between rounds: back to the card table once you have watched; null mid-round. */
  readonly onPlan: (() => void) | null;
  /** The fight is over: leave the scene (to its result) once you have watched it end. */
  readonly onLeave: (() => void) | null;
  /** How things stood before these beats, where the beats haven't yet said. */
  readonly before: StageStart | null;
  /** Where the fight happens, for the stage's backdrop. */
  readonly place: FightPlace;
  /** How much of each fighter's bars you can see. */
  readonly sightOf: SightOf;
}

const EARLIER_SHOWN = 2;

/** The beats of the exchange that beat `at` belongs to. */
function exchangeAround(beats: readonly FightBeat[], at: number): readonly FightBeat[] {
  const start = beats.slice(0, at + 1).findLastIndex((b) => b.kind === 'divider');
  const end = beats.findIndex((b, i) => i > at && b.kind === 'divider');
  return beats.slice(start + 1, end < 0 ? undefined : end);
}

/**
 * Everyone who has stood on the field this fight: those standing now, and those gone (a clone
 * that popped within these lines) from the fight's cast, so each is named and sided.
 */
function everyoneSeen(view: CombatView): Pick<CombatantView, 'id' | 'name' | 'side'>[] {
  const gone = (view.cast ?? []).filter((c) => !view.combatants.some((v) => v.id === c.id));
  return [...view.combatants, ...gone];
}

/** Who acts in this exchange, in order, as side-coloured tags: struck through once done, the one acting lit. */
function ActingOrder({
  beats,
  at,
  fighters,
  names,
}: {
  readonly beats: readonly FightBeat[];
  readonly at: number;
  readonly fighters: readonly Pick<CombatantView, 'id' | 'name' | 'side'>[];
  readonly names: FightNames;
}) {
  const exchange = exchangeAround(beats, at);
  const actors = [...new Set(exchange.flatMap((b) => (b.actorId ? [b.actorId] : [])))];
  if (actors.length === 0) return null;
  const now = beats[at]?.actorId;
  const firstBeat = (id: string) => {
    const first = exchange.find((b) => b.actorId === id);
    return first ? beats.indexOf(first) : -1;
  };
  return (
    <p className="acting-order">
      <span>Order</span>
      {actors.map((id) => {
        const f = fighters.find((c) => c.id === id);
        const state = id === now ? 'now' : firstBeat(id) < at ? 'done' : 'waiting';
        return (
          <span key={id} className={`order-tag ${f?.side ?? ''} ${state}`} title={f?.name}>
            {names.get(id)?.label ?? f?.name}
          </span>
        );
      })}
    </p>
  );
}

/** The beat being told, with the two before it fading above. */
function BeatText({ beats, at }: { readonly beats: readonly FightBeat[]; readonly at: number }) {
  const beat = beats[at];
  const earlier = beats
    .slice(0, at)
    .filter((b) => b.kind === 'line')
    .slice(-EARLIER_SHOWN);
  return (
    <section className="beat-text paper-sheet" aria-live="polite">
      {earlier.map((b, i) => (
        <p key={`${at}-${i}`} className="earlier story">
          {b.text}
        </p>
      ))}
      {beat && (
        <p key={at} className={beat.kind === 'divider' ? 'divider' : 'story now'}>
          {beat.text} <Chips chips={beat.chips} />
        </p>
      )}
    </section>
  );
}

/** Beside the stage on a wide screen: every line told so far, newest last. */
function ToldSoFar({ beats, at }: { readonly beats: readonly FightBeat[]; readonly at: number }) {
  const told = beats.slice(0, at + 1);
  if (told.length === 0) return null;
  return (
    <section className="told-so-far" aria-label="Told so far">
      <h3 className="plan-heading">Told so far</h3>
      {told.map((b, i) =>
        b.kind === 'divider' ? (
          <p key={i} className="divider">
            {b.text}
          </p>
        ) : (
          <p key={i} className="story log-line">
            {b.text} <Chips chips={b.chips} />
          </p>
        ),
      )}
    </section>
  );
}

/** A fighter's pools as a beat says they stand, over what they were before it. */
function poolsAt(fighter: CombatantView, said: Readonly<Record<string, number>>): CombatantView {
  const meters = fighter.meters?.map((m) => ({ ...m, value: said[m.id] ?? m.value }));
  return {
    ...fighter,
    chakra: said.chakra ?? fighter.chakra,
    ...(meters ? { meters } : {}),
  };
}

/**
 * Fighters as the beat being shown leaves them: health, pools and statuses from the beat, over how they
 * stood before these beats (`before`) where the beats haven't said yet.
 */
function fightersAt(
  view: CombatView,
  beat: FightBeat | undefined,
  before: readonly CombatantView[] | null,
): CombatantView[] {
  // Someone who joined during these beats (a clone, a summons) stands on the stage only from the
  // line that brought them; where the lines say no one, everyone is shown.
  const present = new Set([...(beat?.present ?? []), ...(before ?? []).map((b) => b.id)]);
  const onStage = (c: CombatantView) => !beat || beat.present.length === 0 || present.has(c.id);
  return [...view.combatants, ...goneSince(view, beat)].filter(onStage).map((c) => {
    const was = before?.find((b) => b.id === c.id);
    const start = was
      ? {
          ...c,
          chakra: was.chakra,
          statuses: was.statuses,
          ...(was.meters ? { meters: was.meters } : {}),
        }
      : c;
    const health = beat?.health[c.id] ?? c.health;
    const statuses = beat?.statuses[c.id] ?? start.statuses;
    return { ...poolsAt(start, beat?.pools[c.id] ?? {}), health, statuses };
  });
}

interface StageProps {
  readonly view: CombatView;
  readonly beat: FightBeat | undefined;
  readonly fighters: readonly CombatantView[];
  /** The field the stage draws (as it stood before the beats, while they play). */
  readonly field: CombatView['spacing'];
  readonly place: FightPlace;
  /** The play has stopped because this beat comes at you: the scene says so across it. */
  readonly atYou: boolean;
  /** What is told of the beat, under the stage. */
  readonly children: ReactNode;
}

/** Both sides as the beat leaves them, the one acting lit, and the beat told under them. */
function Stage({ view, beat, fighters, field, place, atYou, children }: StageProps) {
  const names = fightNames(view);
  const shown = useMemo(
    () => ({ ...view, combatants: fighters, ...(field ? { spacing: field } : {}) }),
    [view, fighters, field],
  );
  return (
    <>
      <FightStage
        view={shown}
        backdrop={place.backdrop}
        slot={place.slot}
        names={names}
        actorId={beat?.actorId ?? null}
        targetId={beat?.targetId ?? null}
        range={beat?.range ?? view.range ?? null}
        banner={atYou ? 'Coming at you' : null}
      />
      {children}
    </>
  );
}

/** The field the stage draws: as it stood before the beats while they play, and as it ends after. */
function fieldShown(view: CombatView, start: StageStart | null, done: boolean) {
  return done ? view.spacing : (start?.spacing ?? view.spacing);
}

/** Who on the stage is you; watching only, no one is, and nothing stops the play for you. */
function yourId(view: CombatView): string | null {
  if (view.watched) return null;
  return view.combatants.find((c) => c.side === 'player')?.id ?? null;
}

/** Everyone's bars as the beat leaves them, flashing what it moved, the one acting lit. */
function Vitals(props: {
  readonly view: CombatView;
  readonly beats: readonly FightBeat[];
  readonly fighters: readonly CombatantView[];
  readonly play: ReturnType<typeof usePlayback>;
  readonly before: readonly CombatantView[] | null;
  readonly sightOf: SightOf;
}) {
  const { view, play } = props;
  return (
    <Gauges
      fighters={props.fighters}
      pulses={beatPulses(props.beats, play.at, play.arrival, props.before)}
      shared={fightMeters(view)}
      sightOf={props.sightOf}
      names={fightNames(view)}
      lit={play.beat?.actorId ?? null}
    />
  );
}

/**
 * The fight as it plays: both sides on the stage, one beat at a time. Whoever acts is lit,
 * whoever they act on is marked, health moves as it happens, and the line is told below. It
 * plays on its own (faster if you like), stops when something comes at you, and once it has
 * played offers what comes next. On a wide screen what has been told so far, or what meets the
 * blow when it stopped for you, stays beside it over everyone's bars.
 */
export function WatchScreen(props: WatchScreenProps) {
  const { view, beats, fresh, onWatched } = props;
  const youId = yourId(view);
  const play = usePlayback({ beats, youId, fresh, onDone: onWatched });
  const beat = play.beat;
  useWatchKeys(play, props);
  useBeatSounds(beat, youId, play.arrival);
  // Once played, everyone stands as they are now (pools gathered back, dazes worn off at the end).
  const start = props.before;
  const before = start?.combatants ?? null;
  const fighters = useMemo(
    () => (play.done ? view.combatants : fightersAt(view, beat, before)),
    [play.done, view, beat, before],
  );
  const wide = useWideScreen();
  const vitals = <Vitals {...{ view, beats, fighters, play, before }} sightOf={props.sightOf} />;
  const incoming = play.stoppedForYou && (
    <Incoming ready={start?.ready ?? []} range={beat?.range} onCarryOn={play.toggle} />
  );
  // The heading names the stretch you are in; a divider being told now is the beat itself.
  const heading = beats.slice(0, play.at).findLast((b) => b.kind === 'divider')?.text;
  return (
    <>
      <header className="scene-head watch-head">
        <h1>{heading ?? 'The fight'}</h1>
      </header>
      <main className="page watch-screen">
        <Pane name="stage">
          <ActingOrder
            beats={beats}
            at={play.at}
            fighters={everyoneSeen(view)}
            names={fightNames(view)}
          />
          <Stage
            view={view}
            beat={beat}
            fighters={fighters}
            field={fieldShown(view, start, play.done)}
            place={props.place}
            atYou={play.stoppedForYou}
          >
            <BeatText beats={beats} at={play.at} />
            {!wide && incoming}
          </Stage>
          {!wide && vitals}
          <PlaybackBar play={play} watched={view.watched ?? false} />
        </Pane>
        {wide && (
          <Pane name="beside">
            {incoming || <ToldSoFar beats={beats} at={play.at} />}
            {vitals}
          </Pane>
        )}
      </main>
      {play.done && (
        <NextSteps
          view={view}
          waiting={props.waiting}
          onPick={props.onPick}
          onPlan={props.onPlan}
          onLeave={props.onLeave}
        />
      )}
    </>
  );
}
