import { useKeys } from '../../../layout/useKeys';
import { useWideScreen } from '../../../layout/useWideScreen';

import type { usePlayback } from './usePlayback';
import { enterGoesOn, type WatchNextProps } from './WatchControls';

type Playback = ReturnType<typeof usePlayback>;

/**
 * On the desktop layout: Space plays or pauses, the arrows step a beat back or on, S skips to
 * the end, and once it has played Enter goes on. Each control shows its key (`KeyCap`).
 */
export function useWatchKeys(play: Playback, props: WatchNextProps): void {
  const wide = useWideScreen();
  const playing = {
    ' ': play.toggle,
    ArrowLeft: () => {
      play.step(-1);
    },
    ArrowRight: () => {
      play.step(1);
    },
    s: play.skip,
    S: play.skip,
  };
  // Stopped because something came at you, Enter carries on as Space does.
  const stopped = play.stoppedForYou ? { ...playing, Enter: play.toggle } : playing;
  useKeys(play.done ? { Enter: enterGoesOn(props) } : stopped, wide);
}
