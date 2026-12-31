/**
 * What is played, told to our own server one nameless line a round, only while a parent allows it
 * (ADR 0010). The line is the address of an empty POST, which the server logs and nothing else.
 */

import { MOVED } from '../site';
import { useGameStore } from '../stores/gameStore';

/** `left` is a round with something done in it, `looked` one without; `resumed` takes a left one up. */
export type PlayEnd = 'reached' | 'lost' | 'left' | 'looked' | 'resumed';

const MOST_MINUTES = 60;

/** `ms` is how long this sitting has lasted; an endless game's level is 0. */
export function tellPlayed(game: string, level: number, ms: number, end: PlayEnd): void {
  if (!MOVED || !useGameStore.getState().sharesPlay) return;
  const minutes = Math.min(MOST_MINUTES, Math.max(0, Math.round(ms / 60_000)));
  // A line that does not arrive is let go: nothing in the game waits for it.
  try {
    void fetch(`/played/${game}/${level}/${minutes}/${end}`, {
      method: 'POST',
      keepalive: true,
    }).catch(() => {});
  } catch {
    // As above.
  }
}

/**
 * One stretch on one of Lallipall's tracks, from its opening to a win or a leaving: the track has no
 * round of the play session's, so its view tells of it.
 */
export function startSitting(game: string, level: number) {
  let since = Date.now();
  let thrown = false;
  let over = false;
  const end = (how: PlayEnd) => {
    over = true;
    tellPlayed(game, level, Date.now() - since, how);
  };
  return {
    threw() {
      thrown = true;
    },
    won() {
      if (!over) end('reached');
    },
    /** A track won and played anew is another round; one begun again is the same. */
    again() {
      if (!over) return;
      since = Date.now();
      thrown = over = false;
    },
    /** A visit for a crate left unopened, which is no round. */
    visit() {
      if (!thrown) over = true;
    },
    leave() {
      if (!over) end(thrown ? 'left' : 'looked');
    },
  };
}

export type Sitting = ReturnType<typeof startSitting>;
