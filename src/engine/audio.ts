/**
 * The app's sounds: wood, water, a kannel's strings and the animals' voices, made by `art/sounds.py`. A sound that has
 * not arrived yet, or cannot be decoded, stays silent; the game never waits for one.
 */
import { OWN_HEIGHT, rateOf as noteRateOf, type Note } from './song';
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
  | 'munch'
  | 'chew'
  | 'right'
  | 'wrong'
  | 'lifeLost'
  | 'streak'
  | 'star'
  | 'roundEnd'
  | 'levelUp'
  | 'raft';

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

/** Seconds of silence a sound begins with, which its start leaves out: a call a tenth of a second late feels slow. */
const silences = new WeakMap<AudioBuffer, number>();
const HEARD = 0.03;
function silenceOf(buffer: AudioBuffer): number {
  const samples = buffer.getChannelData(0);
  let peak = 0;
  for (const sample of samples) peak = Math.max(peak, Math.abs(sample));
  const first = samples.findIndex((sample) => Math.abs(sample) > peak * HEARD);
  return Math.max(0, first / buffer.sampleRate - 0.005);
}

/** Fetches and decodes one sound; an offline context needs no tap for it. */
const decoded = (url: string, priority: RequestPriority = 'auto'): Promise<AudioBuffer> =>
  fetch(url, { priority })
    .then((response) => response.arrayBuffer())
    .then((bytes) => new OfflineAudioContext(1, 1, 44100).decodeAudioData(bytes))
    .then((buffer) => {
      silences.set(buffer, silenceOf(buffer));
      return buffer;
    });

/** Fetches every sound that is not here yet. */
export function fetchSounds(): void {
  if (typeof OfflineAudioContext === 'undefined') return;
  for (const url of Object.values(FILES)) {
    if (buffers.has(url) || onTheWay.has(url)) continue;
    onTheWay.add(url);
    // Ahead of its turn, and a picture is missed sooner.
    decoded(url, 'low')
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

/** Readies the sound within a tap, for what sounds only later: iOS lets a page begin in a tap alone. */
export function wakeAudio(): void {
  fetchSounds();
  try {
    const ctx = getAudioContext();
    if (ctx && ctx.state !== 'running') ctx.resume().catch(() => undefined);
  } catch {
    // No sound here - ignore silently
  }
}

/** Whether a sound would be heard at once; until a page's first tap none is. */
export const isAudioAwake = (): boolean => audioContext?.state === 'running';

/** Sends a sound off, `delay` seconds from now. */
function start(
  ctx: AudioContext,
  buffer: AudioBuffer,
  loud: number,
  { delay = 0, rate = 1, pan = 0 } = {},
): AudioBufferSourceNode {
  const source = ctx.createBufferSource();
  const gain = ctx.createGain();
  source.buffer = buffer;
  source.playbackRate.value = rate;
  gain.gain.value = loud;
  source.connect(gain);
  if (pan) {
    const side = ctx.createStereoPanner();
    side.pan.value = pan;
    gain.connect(side).connect(ctx.destination);
  } else gain.connect(ctx.destination);
  source.start(ctx.currentTime + delay, silences.get(buffer));
  return source;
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
    start(ctx, buffer, VOLUME * volume, { delay, rate });
  } catch {
    // Audio playback failed - ignore silently
  }
}

export const playSound = (type: SoundType, active = true): void => play(SOUND_FILES[type], active);

/** The same sound higher or lower, louder or softer, for one that comes again and again. */
export const playVaried = (
  type: SoundType,
  active: boolean,
  how: { rate?: number; volume?: number },
): void => play(SOUND_FILES[type], active, how);

/** Plays a moment, `delay` seconds from now on the audio clock. */
export const playMoment = (moment: Moment, active = true, delay = 0): void =>
  play(moment, active, { delay });

/** Whether a singer's voice is here to be heard. */
export const canSing = (who: Singer): boolean => {
  try {
    return buffers.has(urlOf(who)) && getAudioContext() !== null;
  } catch {
    return false;
  }
};

/** An animal's own note, each of them drawn at its height; a wrong one is sung flat. */
export const playSinger = (who: Singer, active = true, flat = false): void =>
  playNote({ who, height: OWN_HEIGHT }, active, flat);

/** The singer's voice, higher or lower: a note of the child's own song, or one of a family. */
export const playNote = (note: Note, active = true, flat = false): void =>
  play(note.who, active, { rate: noteRateOf(note) * (flat ? 0.9 : 1) });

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

const recordings = new Map<string, Promise<AudioBuffer | undefined>>();
/** Fetches a recording ahead of its turn; one that failed is tried again the next time. */
export function fetchRecording(url: string): Promise<AudioBuffer | undefined> {
  const here = recordings.get(url);
  if (here) return here;
  const coming =
    typeof OfflineAudioContext === 'undefined'
      ? Promise.resolve(undefined)
      : decoded(url)
          .then((buffer) => {
            buffers.set(url, buffer);
            return buffer;
          })
          .catch(() => {
            recordings.delete(url);
            return undefined;
          });
  recordings.set(url, coming);
  return coming;
}

/** A recording is listened to, so it is louder than what goes along with a game. */
const LISTENED = 0.8;
let stopRecording = (): void => undefined;
/** Plays a recording as soon as it is here, one at a time; what it gives back stops it, also before it has begun. */
export function playRecording(url: string, active = true): () => void {
  stopRecording();
  const ctx = active ? getAudioContext() : null;
  if (!ctx) return () => undefined;
  if (ctx.state !== 'running') ctx.resume().catch(() => undefined);
  let source: AudioBufferSourceNode | null = null;
  let stopped = false;
  void fetchRecording(url).then((buffer) => {
    if (!buffer || stopped) return;
    source = start(ctx, buffer, LISTENED);
  });
  stopRecording = () => {
    if (stopped) return;
    stopped = true;
    source?.stop();
  };
  return stopRecording;
}

/**
 * When the last call ends, by the audio clock. Not by its `ended` event: a phone call or another app may
 * swallow that, and he would never speak again.
 */
let callsUntil = 0;
/**
 * Plays a short call to its end: while one sounds no other begins, so none is ever cut. One that is not
 * here yet is fetched for the next time, since late it would belong to something else.
 */
export function playCall(url: string, active = true, volume = 1): void {
  playCalls([url], active, volume);
}
/** Seconds between the voices of several calls at once. */
const VOICES_APART = 0.4;
/** Calls that fall in one after another, as a choir does. */
export function playCalls(urls: readonly string[], active = true, volume = 1): void {
  if (!active) return;
  try {
    const ctx = getAudioContext();
    if (!ctx) return;
    if (ctx.state !== 'running') ctx.resume().catch(() => undefined);
    if (ctx.currentTime < callsUntil) return;
    const here = urls.flatMap((url) => {
      const buffer = buffers.get(url);
      if (!buffer) void fetchRecording(url);
      return buffer ? [buffer] : [];
    });
    here.forEach((buffer, i) => {
      const delay = i * VOICES_APART;
      start(ctx, buffer, LISTENED * volume, { delay });
      callsUntil = Math.max(callsUntil, ctx.currentTime + delay + buffer.duration);
    });
  } catch {
    // No sound, and the game goes on
  }
}

export interface ChoirPart {
  url: string;
  /** When it begins in each bar, in seconds. */
  at: number;
  /** Where it comes from, -1 at the left and 1 at the right. */
  pan: number;
}
/** The more sound together, the softer each. */
const loudOf = (parts: number): number => LISTENED / Math.max(1, Math.sqrt(parts * 0.75));
/** A bar is put on the clock so long before it begins, in seconds. */
const AHEAD = 0.25;
/** In milliseconds: until the first bar, and between two looks at whether the clock goes. */
const SOON = 60;
const ASLEEP = 150;

/**
 * Recordings that call over one another, again and again, as soon as all are here. What it gives back stops them.
 */
export function playChoir(parts: readonly ChoirPart[], long: number, active = true): () => void {
  const ctx = active && parts.length > 0 ? getAudioContext() : null;
  if (!ctx) return () => undefined;
  const sounding = new Set<AudioBufferSourceNode>();
  let timer: ReturnType<typeof setTimeout> | undefined;
  let stopped = false;
  if (ctx.state !== 'running') ctx.resume().catch(() => undefined);
  const loud = loudOf(parts.length);
  void Promise.all(parts.map(({ url }) => fetchRecording(url))).then((here) => {
    if (stopped) return;
    /** Puts the bar that begins at `begins` on the clock, and then the next one. */
    const play = (begins: number) => {
      // Until the page is touched the clock stands, and all that is put on it would sound at once.
      if (ctx.state !== 'running') {
        timer = setTimeout(() => play(performance.now() + SOON), ASLEEP);
        return;
      }
      const wait = (begins - performance.now()) / 1000;
      for (const [i, { at, pan }] of parts.entries()) {
        const buffer = here[i];
        if (!buffer) continue;
        const source = start(ctx, buffer, loud, { delay: Math.max(0, wait) + at, pan });
        sounding.add(source);
        source.onended = () => sounding.delete(source);
      }
      timer = setTimeout(
        () => play(begins + long * 1000),
        Math.max(0, (wait + long - AHEAD) * 1000),
      );
    };
    play(performance.now() + SOON);
  });
  return () => {
    stopped = true;
    clearTimeout(timer);
    for (const source of sounding) source.stop();
  };
}
