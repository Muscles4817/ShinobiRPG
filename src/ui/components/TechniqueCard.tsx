import type { Discipline, Effort, StatGrade } from '@/game';

/** One kanji per discipline, printed faintly on each card. */
const GLYPH: Readonly<Record<Discipline | 'basic', string>> = {
  taijutsu: '体',
  ninjutsu: '忍',
  genjutsu: '幻',
  kenjutsu: '剣',
  fuuinjutsu: '封',
  basic: '基',
};

interface TechniqueCardProps {
  readonly name: string;
  readonly detail: string;
  readonly discipline: Discipline | 'basic';
  readonly ghost?: boolean;
  /** The technique's rank, stamped in the corner. */
  readonly rank?: StatGrade;
  /** Learned a rank above your grade: stamped until it steadies. */
  readonly unstable?: boolean;
  /** A body move your strike plays from (your style): stamped. */
  readonly inStyle?: boolean;
  /**
   * A slip rather than a deck card: short and wide, for lists on paper (the academy file) where
   * a deck card's tall face would only be empty space.
   */
  readonly slip?: boolean;
  /**
   * A wide row, for the fight's plan list (`docs/design/fight-screen-plan.md`): the name and its
   * phrase on the left, the discipline's kanji faint behind the right edge.
   */
  readonly row?: boolean;
  /** What it costs from a pool, on the right of a row in the pool's colour ("12 chakra"). */
  readonly effort?: Effort | undefined;
  /** A word stamped on the card in seal ink ("Chosen", "Clan art"). */
  readonly stamp?: string;
}

/**
 * The card used for techniques everywhere: the Jutsu deck and the hand in fights, and as a short
 * slip in lists on paper. Its rank, an unsteady technique and a move of your style show as ink
 * stamps.
 */
export function TechniqueCard({
  name,
  detail,
  discipline,
  ghost = false,
  rank,
  unstable = false,
  inStyle = false,
  slip = false,
  row = false,
  effort,
  stamp,
}: TechniqueCardProps) {
  const kind = `${ghost ? ' ghost' : ''}${slip ? ' slip' : ''}${row ? ' row' : ''}`;
  return (
    <span className={`tcard t-${discipline}${kind}`}>
      <span className="tname">{name}</span>
      {rank && (
        <span className="badge trank" data-grade={rank} aria-label={`Rank ${rank}`}>
          {rank}
        </span>
      )}
      <span className="tglyph" aria-hidden="true">
        {GLYPH[discipline]}
      </span>
      {unstable && <span className="badge tunstable">Unstable</span>}
      {inStyle && <span className="badge tstyle">Style</span>}
      {stamp && <span className="badge tstamp">{stamp}</span>}
      <span className="tdetail">{detail}</span>
      {effort && <EffortTag effort={effort} />}
    </span>
  );
}

/** A cost from a pool, in the pool's colour ("12 chakra", "6 breath"). */
export function EffortTag({ effort }: { readonly effort: Effort }) {
  return (
    <span className={`effort-tag ${effort.pool}`}>
      {effort.amount} {effort.pool}
    </span>
  );
}
