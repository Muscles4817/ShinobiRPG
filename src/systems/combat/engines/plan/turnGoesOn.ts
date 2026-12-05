import { alive } from '../../rules/body';
import { fighterIn, type Round } from './state';

/**
 * Whether a turn goes on to its next step (a flurry's next blow, a technique's next effect, a
 * chain's next link): only while its maker still stands. A maker felled part-way through their
 * own turn (a riposte, a counter's answer) is down, and nothing more of the turn happens or is
 * told; only their fall is.
 */
export function turnGoesOn(round: Round, actorId: string): boolean {
  const actor = fighterIn(round, actorId);
  return actor !== undefined && alive(actor);
}
