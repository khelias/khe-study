/**
 * Which frame of a living piece shows when. `art/alive.py` draws the frames in this order: ten poses
 * (or the first two, for one that only blinks) or eight steps of a walk, a hop or a wingbeat.
 */

/** `sorry` is Lallipall's alone (`art/him-model.ts`). */
export type Act = 'idle' | 'sing' | 'sleep' | 'stand' | 'sorry';

export const STEPS = 8;
const [REST, SHUT] = [0, 1];
const LOOKS = [
  [2, 3, 4],
  [5, 6, 7],
] as const;
const NOTE_AT = 8;

/** The acts that are one frame, held. */
export const HELD: Partial<Record<Act, number>> = { stand: REST, sleep: SHUT, sorry: 10 };

/** Milliseconds: a step's frame, one stretch of idling, a head's turn, a blink, and a note with its rest. */
const STEP = 80;
const STRETCH = 2600;
const TURN = 60;
const BLINK = 120;
const NOTE = 600;
const NOTES = 3;
const SONG = [
  [NOTE_AT, 70],
  [NOTE_AT + 1, 300],
  [NOTE_AT, 70],
] as const;

/** A number from 0 to 1 that is always the same for the same piece and stretch. */
function chance(seed: number, turn: number): number {
  const x = Math.sin(seed * 127.1 + turn * 311.7 + 74.7) * 43758.5453;
  return x - Math.floor(x);
}

/** The frame that is on at `t` of a row of frames with their milliseconds; at rest after the last. */
function inRow(row: readonly (readonly [frame: number, ms: number])[], t: number): number {
  let end = 0;
  for (const [frame, ms] of row) {
    end += ms;
    if (t < end) return frame;
  }
  return REST;
}

/** In each stretch a piece rests a while, and then blinks once or twice or looks round. */
function idle(frames: number, seed: number, t: number): number {
  const turn = Math.floor(t / STRETCH);
  const from = 200 + chance(seed, turn) * 900;
  const since = t - turn * STRETCH - from;
  if (since < 0) return REST;
  const what = chance(seed + 0.5, turn);
  if (frames <= SHUT + 1 || what < 0.45) return inRow([[SHUT, BLINK]], since);
  if (what < 0.6) {
    return inRow(
      [
        [SHUT, BLINK],
        [REST, BLINK],
        [SHUT, BLINK],
      ],
      since,
    );
  }
  const [a, b, c] = LOOKS[what < 0.8 ? 0 : 1];
  const hold = 400 + chance(seed + 0.25, turn) * 700;
  return inRow(
    [
      [a, TURN],
      [b, TURN],
      [c, hold],
      [b, TURN],
      [a, TURN],
    ],
    since,
  );
}

/** The frame of a piece `t` milliseconds into its act; `seed` keeps two pieces from moving together. */
export function frameAt(frames: number, act: Act, seed: number, t: number): number {
  if (frames <= 1 || act === 'stand') return REST;
  if (frames === STEPS) return Math.floor(t / STEP) % STEPS;
  const held = HELD[act];
  if (held !== undefined) return held < frames ? held : REST;
  if (act === 'sing' && frames > NOTE_AT + 1 && t < NOTE * NOTES) return inRow(SONG, t % NOTE);
  return idle(frames, seed, t);
}
