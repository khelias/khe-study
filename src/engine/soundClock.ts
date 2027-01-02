/**
 * The one audio context and how it is brought back. After a lock, an alarm, a call or another app iOS can leave it
 * silent while it says `running`: only its clock tells, since it stands still. A `resume()` alone does not open the
 * phone's output again; a `suspend()` that has settled and then a `resume()` does (WebKit 263627 and 276016, and the
 * cure of PixiJS sound, pull request 423).
 */

/** In milliseconds: between two looks at the clock, and how long one waking may hold back the next. */
const LOOK = 1000;
/** As long after the page has come back into sight, for a child who touches it at once. */
const LOOK_SOON = 250;
const WAKING = 1000;
/** After so many wakings in vain the context is given up for a new one. */
const TRIES = 4;

let context: AudioContext | undefined;
/** Whether it has run: until then it waits for the page's first tap, and a `resume()` is enough. */
let hasRun = false;
/** What the clock said at the last look, and where it was seen to stand. */
let looked: number | undefined;
let stoodAt: number | undefined;
/** Touches since the clock last went that tried to wake it, and when the last of them did. */
let tried = 0;
let triedAt = -Infinity;
/** The waking under way, if any. */
let waking: object | null = null;
let watch: ReturnType<typeof setInterval> | undefined;

/** iOS mutes a page by the phone's silent switch unless it says that it plays media, which also stops other music. */
function playsMedia(): void {
  const session = (navigator as { audioSession?: { type: string } }).audioSession;
  if (session) session.type = 'playback';
}

const ignore = (): void => undefined;

function look(): void {
  if (context?.state !== 'running' || document.hidden) {
    looked = stoodAt = undefined;
    return;
  }
  const now = context.currentTime;
  hasRun = true;
  stoodAt = now === looked ? now : undefined;
  if (looked !== undefined && now > looked) tried = 0;
  looked = now;
}

/** Back in sight: a sound that the page knows to have stopped may go on without a touch, and the clock tells of the others. */
function onShown(): void {
  if (document.hidden || !context || !hasRun) return;
  if (context.state !== 'running') context.resume().catch(ignore);
  look();
  setTimeout(look, LOOK_SOON);
}

/** A clock that has gone on since was brought back by the phone itself. */
const stands = (ctx: AudioContext): boolean => stoodAt !== undefined && ctx.currentTime === stoodAt;

export function getAudioContext(): AudioContext | undefined {
  if (!context && window.AudioContext) {
    playsMedia();
    context = new AudioContext();
    if (!watch) {
      watch = setInterval(look, LOOK);
      document.addEventListener('visibilitychange', onShown);
    }
  }
  return context;
}

/** Whether a sound would be heard at once; until a page's first tap none is. */
export const isAudioAwake = (): boolean => context?.state === 'running' && !stands(context);

/** What is put on a clock that stands would all sound at once when it goes again; what the waking touch asked for may. */
export const isAudioLost = (): boolean =>
  hasRun && !isAudioAwake() && performance.now() - triedAt > WAKING;

/** Silences it, and once that has settled lets it sound again. */
function reconnect(ctx: AudioContext): void {
  const mine = {};
  waking = mine;
  const done = () => {
    if (waking !== mine) return;
    waking = null;
    // The output opens a moment later, and the rest of the same tap must not close it again.
    looked = stoodAt = undefined;
  };
  // WebKit may leave either promise hanging, and the next tap has to be free to try.
  setTimeout(done, WAKING);
  ctx
    .suspend()
    .then(() => (document.hidden ? undefined : ctx.resume()))
    .catch(ignore)
    .finally(done);
}

/** A new one may begin only in what the browser takes for a touch, and the start of a drag is none. */
function renew(old: AudioContext): void {
  if (navigator.userActivation?.isActive === false) return;
  old.close().catch(ignore);
  context = looked = stoodAt = undefined;
  hasRun = false;
  tried = 0;
  getAudioContext()?.resume().catch(ignore);
}

/** Makes it ready within a touch: iOS lets a page begin, and begin again, only there. */
export function wakeContext(): void {
  const ctx = getAudioContext();
  if (!ctx || waking || isAudioAwake()) return;
  // One tap is several events.
  if (performance.now() - triedAt > WAKING) {
    triedAt = performance.now();
    tried += 1;
  }
  const state = ctx.state;
  if (state === 'running') hasRun = true;
  // A `suspend()` may hang while the phone holds the sound.
  if (!hasRun || state === 'interrupted') ctx.resume().catch(ignore);
  else if (tried > TRIES) renew(ctx);
  else reconnect(ctx);
}
