/** What is heard of a throw: wood, water and strings from the app's own sounds, and his name, called whole. */
import {
  fetchRecording,
  playCall,
  playCalls,
  playScaleNote,
  playSinger,
  playVaried,
} from '../../engine/audio';
import type { Flyer } from '../../engine/lallipall';
import type { SimEvent } from './stage/sim';
import type { TrickMoment } from './stage/tricks';

const VOICES = Object.values(
  import.meta.glob<string>('./voices/*.m4a', {
    eager: true,
    query: '?url&no-inline',
    import: 'default',
  }),
);

export const fetchCalls = (): void => VOICES.forEach((url) => void fetchRecording(url));

let turn = 0;
/** "Lallipall!", each time another way, and only when it is he who flies. */
export function callHim(active: boolean, who: Flyer = 'lalli', volume = 1): void {
  if (who !== 'lalli') return;
  if (VOICES.length > 0) playCall(VOICES[turn++ % VOICES.length]!, active, volume);
}

/** All of them together, only when every crate is down. */
export const callAll = (active: boolean, who: Flyer = 'lalli'): void => {
  if (who === 'lalli') playCalls(VOICES, active, 0.75);
};

/** He goes up, by his own will or an animal's. */
export const hopAndCall = (active: boolean, who?: Flyer): void => {
  playVaried('hop', active, { rate: 0.8 });
  callHim(active, who);
};

const OF_TRICKS: Readonly<Record<TrickMoment, (on: boolean, who: Flyer) => void>> = {
  gulp: (on) => {
    playSinger('frog', on);
    playVaried('hop', on, { rate: 0.6 });
  },
  // From inside the frog.
  shout: (on, who) => callHim(on, who, 0.35),
  spit: (on) => playVaried('puff', on, { rate: 1.3 }),
  prick: (on) => playVaried('whistle', on, { rate: 1.4 }),
  burst: (on) => playVaried('puff', on, { rate: 1.1 }),
  honk: (on) => playVaried('tilt', on, { rate: 0.8 }),
  toss: hopAndCall,
  belly: (on) => {
    playSinger('bear', on);
    playVaried('hop', on, { rate: 0.5 });
  },
  push: (on) => playVaried('hop', on, { rate: 0.9 }),
  turn: () => undefined,
  kick: (on) => {
    playVaried('lay', on, { rate: 0.7 });
    playVaried('puff', on, { rate: 1.2 });
  },
  juggle: (on) => playVaried('nut', on, { rate: 1.2 }),
};

/** Crates knock against each other more often than one can hear. */
const APART_MS = 45;
let knocked = 0;

export function playEvent(event: SimEvent, on: boolean, who: Flyer): void {
  switch (event.what) {
    case 'bounce':
      playVaried('hop', on, { rate: Math.min(1.5, 0.9 + event.count * 0.08) });
      callHim(on, who);
      break;
    case 'boing':
      playVaried('hop', on, { rate: 0.7 });
      playScaleNote(Math.min(9, event.count + 3), on);
      callHim(on, who);
      break;
    case 'slam':
      playVaried('lay', on, { rate: 0.75 });
      break;
    case 'knock': {
      const now = performance.now();
      if (now - knocked < APART_MS) return;
      knocked = now;
      const volume = Math.min(0.9, 0.2 + event.hit * 0.1);
      playVaried('lay', on, { rate: 1.1 + Math.random() * 0.5, volume });
      break;
    }
    case 'splash':
      playVaried('splash', on, { rate: 1.2 - event.size * 0.4, volume: 0.3 + event.size * 0.7 });
      break;
    case 'gone':
      playVaried('splash', on, { rate: 1.3, volume: 0.6 });
      playScaleNote(Math.max(0, 7 - event.left), on);
      break;
    case 'jump':
      playVaried('hop', on, { rate: 1.4 });
      callHim(on, who);
      break;
    case 'smash':
      playVaried('lay', on, { rate: 0.5, volume: 1 });
      playVaried('nut', on, { rate: 0.6 });
      break;
    case 'shake':
      playVaried('leaves', on, { rate: 1.4 });
      break;
    case 'charge':
    case 'dart':
      playVaried('puff', on, { rate: 0.8 });
      break;
    case 'split':
      playVaried('hop', on, { rate: 1.7 });
      playVaried('take', on, { rate: 1.3 });
      break;
    case 'stop':
      playVaried('tilt', on, { rate: 0.5 });
      break;
    case 'float':
      if (event.on) playVaried('leaves', on, { rate: 0.8 });
      break;
    case 'trick':
      OF_TRICKS[event.moment](on, who);
      break;
    default:
  }
}
