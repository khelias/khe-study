/** Runs the physics by the clock and has it drawn: one throw after another, and what he does between them. */
import type { Track, Place } from '../tracks';
import { TICK, WATER, type Point } from './measures';
import type { Mood, Scene } from './scene';
import { createSim, foresight, type Aim, type Sim, type SimEvent, type Throw } from './sim';

export interface FieldListener {
  /** Everything that happens in the air, for sounds and counters. */
  onEvent: (event: SimEvent) => void;
  /** The crates have come to rest after a throw; so many still stand. */
  onStill: (left: number) => void;
  /** He is back on his stump. */
  onHome: () => void;
}

export interface Field extends Pick<
  Scene,
  'resize' | 'wear' | 'jumper' | 'confetti' | 'bounce' | 'leave' | 'locate' | 'dispose'
> {
  /** Lays a track as the throws made on it have left it; how many crates still stand. */
  lay: (track: Track, throws?: readonly Throw[]) => number;
  /** Only he, before the camera. */
  clear: (place: Place) => void;
  setMood: (mood: Mood) => void;
  setAim: (aim: Aim | null) => void;
  /** Shows the way past the first bounce too. */
  setPast: (past: boolean) => void;
  /** Lets him go as he is aimed; what the throw was, or null when he cannot be thrown now. */
  launch: () => Aim | null;
  /** The tick of the flight at which he jumped, or null when he cannot. */
  jump: () => number | null;
  frame: (dt: number) => void;
  /** Where the crates that stand are, for what points at them. */
  crates: () => Point[];
}

/** Seconds he takes home, and how long the last crate falls in slow motion. */
const HOME = 0.95;
const SLOW = { lasts: 0.55, pace: 0.35 };

export function createField(scene: Scene, listener: FieldListener, calm: boolean): Field {
  let sim: Sim | null = null;
  let see: ReturnType<typeof foresight> | null = null;
  let aim: Aim | null = null;
  let way: ReturnType<ReturnType<typeof foresight>> | null = null;
  let past = false;
  let stale = false;
  let mood: Mood = 'waits';
  let face = false;
  let owed = 0;
  let back: number | null = null;
  let slow = 0;

  const rest = () => {
    aim = null;
    way = null;
    owed = 0;
    slow = 0;
    back = null;
  };
  const flies = () => sim !== null && sim.phase !== 'wait';
  const look = () => {
    see ??= sim && foresight(sim);
    way = aim && see ? see(aim, past) : null;
    stale = false;
  };
  const run = (dt: number) => {
    if (!sim) return;
    owed += dt;
    while (owed >= TICK) {
      owed -= TICK;
      scene.remember();
      sim.tick();
      for (const event of sim.events()) {
        scene.react(event);
        if (event.what === 'gone' && event.left === 0 && !calm) slow = SLOW.lasts;
        listener.onEvent(event);
        if (event.what !== 'still') continue;
        see = null;
        back = 0;
        listener.onStill(sim.left());
      }
    }
  };

  return {
    ...scene,
    lay: (track, throws = []) => {
      rest();
      face = false;
      past = false;
      see = null;
      mood = 'waits';
      sim = createSim(track);
      sim.replay(throws);
      scene.lay(sim, track.place);
      return sim.left();
    },
    clear: (place) => {
      rest();
      sim = null;
      see = null;
      face = true;
      scene.lay(null, place);
    },
    setMood: (next) => {
      mood = next;
    },
    setAim: (next) => {
      aim = !flies() && back === null ? next : null;
      stale = true;
    },
    setPast: (on) => {
      past = on;
      stale = true;
    },
    launch: () => {
      if (!sim || !aim || flies()) return null;
      const made = aim;
      rest();
      sim.launch(made);
      return made;
    },
    jump: () => {
      if (!sim) return null;
      const at = sim.flown;
      return sim.jump() ? at : null;
    },
    crates: () =>
      (sim?.crates ?? []).flatMap(({ goneIn, body: { position: p } }) =>
        goneIn === null && p.y > WATER ? [{ x: p.x, y: p.y, z: p.z }] : [],
      ),
    frame: (dt) => {
      const pace = slow > 0 ? SLOW.pace : 1;
      slow -= dt;
      if (back !== null) {
        back += dt / HOME;
        if (back >= 1) {
          back = null;
          listener.onHome();
        }
      }
      run(dt * pace);
      if (stale) look();
      scene.draw(dt, {
        at: face ? 'face' : back !== null ? 'back' : flies() ? 'fly' : 'home',
        mood,
        aim,
        way,
        between: owed / TICK,
        back: back ?? 0,
        // With no crate left there is nothing to jump for.
        jumps: sim !== null && sim.canJump && sim.left() > 0,
        slow: pace,
      });
    },
  };
}
