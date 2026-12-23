/**
 * The app's sounds: wood, water, a kannel's strings and the animals' voices, made by `art/sounds.py`. A sound that has
 * not arrived yet, or cannot be decoded, stays silent; the game never waits for one.
 */
import type { Singer } from './songTrain';

/** What a game does. */
export type SoundType =
  | 'correct'
  | 'wrong'
  | 'click'
  | 'win'
  | 'tap'
  | 'success'
  | 'error'
  | 'connect'
  | 'lay'
  | 'take'
  | 'tilt'
  | 'splash'
  | 'hop'
  | 'nut'
  | 'whistle'
  | 'puff'
  | 'leaves'
  | 'magpie';

/** The feedback layer's moments (board 3A), each with a file of its name. */
export type Moment =
  'munch' | 'right' | 'wrong' | 'lifeLost' | 'streak' | 'star' | 'roundEnd' | 'levelUp' | 'raft';

const FILES = import.meta.glob<string>('../assets/sounds/*.m4a', {
  eager: true,
  query: '?url&no-inline',
  import: 'default',
});
const urlOf = (name: string): string => FILES[`../assets/sounds/${name}.m4a`] ?? '';

const SOUND_FILES: Record<SoundType, string> = {
  correct: 'right',
  wrong: 'wrong',
  click: 'tap',
  win: 'streak',
  tap: 'tap',
  success: 'right',
  error: 'wrong',
  connect: 'take',
  lay: 'lay',
  take: 'take',
  tilt: 'tilt',
  splash: 'splash',
  hop: 'hop',
  nut: 'nut',
  whistle: 'whistle',
  puff: 'puff',
  leaves: 'leaves',
  magpie: 'magpie',
};

const VOLUME = 0.45;
const buffers = new Map<string, AudioBuffer>();
const onTheWay = new Set<string>();
let audioContext: AudioContext | null = null;

/** Fetches and decodes every sound that is not here yet; an offline context needs no tap for it. */
export function fetchSounds(): void {
  if (typeof OfflineAudioContext === 'undefined') return;
  const decoder = new OfflineAudioContext(1, 1, 44100);
  for (const url of Object.values(FILES)) {
    if (buffers.has(url) || onTheWay.has(url)) continue;
    onTheWay.add(url);
    fetch(url)
      .then((response) => response.arrayBuffer())
      .then((bytes) => decoder.decodeAudioData(bytes))
      .then((buffer) => buffers.set(url, buffer))
      .catch(() => undefined)
      .finally(() => onTheWay.delete(url));
  }
}

/** iOS mutes a page by the phone's silent switch unless it says that it plays media, which also stops other music. */
function playsMedia(): void {
  const session = (navigator as { audioSession?: { type: string } }).audioSession;
  if (session) session.type = 'playback';
}

function getAudioContext(): AudioContext | null {
  if (!audioContext && window.AudioContext) {
    playsMedia();
    audioContext = new AudioContext();
  }
  return audioContext;
}

function play(name: string, active: boolean, { delay = 0, rate = 1, volume = 1 } = {}): void {
  if (!active) return;
  try {
    const ctx = getAudioContext();
    if (!ctx) return;
    if (ctx.state !== 'running') ctx.resume().catch(() => undefined);
    const buffer = buffers.get(urlOf(name));
    if (!buffer) {
      fetchSounds();
      return;
    }
    const source = ctx.createBufferSource();
    const gain = ctx.createGain();
    source.buffer = buffer;
    source.playbackRate.value = rate;
    gain.gain.value = VOLUME * volume;
    source.connect(gain);
    gain.connect(ctx.destination);
    source.start(ctx.currentTime + delay);
  } catch {
    // Audio playback failed - ignore silently
  }
}

export const playSound = (type: SoundType, active = true): void => play(SOUND_FILES[type], active);

/** Plays a moment, `delay` seconds from now on the audio clock. */
export const playMoment = (moment: Moment, active = true, delay = 0): void =>
  play(moment, active, { delay });

/** An animal's own note, each of them drawn at its height; a wrong one is sung flat. */
export const playSinger = (who: Singer, active = true, flat = false): void =>
  play(who, active, { rate: flat ? 0.9 : 1 });

/** Two octaves of the major pentatonic scale over the drawn note, so any run of notes sounds right. */
const PENTATONIC_STEPS = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21];
const rateOf = (step: number): number =>
  2 ** (PENTATONIC_STEPS[Math.min(step, PENTATONIC_STEPS.length - 1)]! / 12);

/** One wooden note of the scale: step 0 is the lowest, so a run of steps rises. */
export const playScaleNote = (step: number, active = true): void =>
  play('bar', active, { rate: rateOf(step) });

/** A major chord on the kannel, for a finished task. */
export const playChord = (active = true): void => {
  for (const [i, step] of [0, 2, 3, 5].entries()) {
    play('string', active, { rate: rateOf(step), delay: i * 0.05, volume: 0.6 });
  }
};
