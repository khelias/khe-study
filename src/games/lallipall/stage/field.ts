/** Runs the physics by the clock and has it drawn: one throw after another, and what he does between them. */
import type { Track, Place } from '../tracks';
import { TICK, WATER, type Point } from './measures';
import type { Mood, Scene } from './scene';
import {
  createSim,
  foresight,
  type Aim,
  type Foresight,
  type Sim,
  type SimEvent,
  type Throw,
  type Way,
} from './sim';

export interface FieldListener {
  /** Everything that happens in the air, for sounds and counters. */
  onEvent: (event: SimEvent) => void;
  /** The crates have come to rest after a throw; so many still stand. */
  onStill: (left: number) => void;
  /** He is back on his stump. */
  onHome: () => void;
  /** An animal has him: he can be pulled back again, or sent off by a tap; `null` once he is off. */
  onWaits: (waits: Sim['waits']) => void;
}

export interface Field extends Pick<
  Scene,
  'resize' | 'wear' | 'jumper' | 'gild' | 'bounce' | 'leave' | 'locate' | 'dispose'
> {
  /** Lays a track as the throws made on it have left it; how many crates still stand. */
  lay: (track: Track, throws?: readonly Throw[]) => number;
  /** Only he, before the camera. */
  clear: (place: Place) => void;
  setMood: (mood: Mood) => void;
  setAim: (aim: Aim | null) => void;
  /** Shows the way past the first bounce too. */
  setPast: (past: boolean) => void;
  /**
   * Lets him go as he is aimed, or null when he cannot be thrown now; `at` is the tick of the flight if
   * it was from a frog's mouth.
   */
  launch: () => { aim: Aim; at: number | null } | null;
  /** The tick of the flight at which the child's tap did something, or null. */
  tap: () => number | null;
  /** What an animal that has him waits for. */
  waits: () => Sim['waits'];
  /** Where he is pulled back from. */
  he: () => Point;
  frame: (dt: number) => void;
  /** Where the crates that stand are, for what points at them. */
  crates: () => Point[];
}

/** Seconds he takes home, and how long the last crate falls in slow motion. */
const HOME = 0.95;
const SLOW = { lasts: 0.55, pace: 0.35 };

export function createField(scene: Scene, listener: FieldListener, calm: boolean): Field {
  let sim: Sim | null = null;
  let see: Foresight | null = null;
  let aim: Aim | null = null;
  let way: Way | null = null;
  let past = false;
  let stale = false;
  let mood: Mood = 'waits';
  let face = false;
  let owed = 0;
  let back: number | null = null;
  let slow = 0;
  let waits: Sim['waits'] = null;
  let moved = false;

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
    if (waits === 'tap') way = see?.sent() ?? null;
    else way = aim && see ? see.thrown(aim, past) : null;
    // What the crane shows changes all the time.
    stale = waits === 'tap';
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
        if (event.what === 'gone') {
          see = null;
          if (event.left === 0 && !calm) slow = SLOW.lasts;
        }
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
      waits = sim.waits;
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
      aim = waits === 'pull' || (!flies() && back === null) ? next : null;
      stale = true;
    },
    setPast: (on) => {
      past = on;
      stale = true;
    },
    launch: () => {
      if (!sim || !aim || (flies() && waits !== 'pull')) return null;
      const made = { aim, at: waits === 'pull' ? sim.flown : null };
      rest();
      sim.launch(made.aim);
      return made;
    },
    tap: () => {
      if (!sim) return null;
      const at = sim.flown;
      return sim.tap() ? at : null;
    },
    waits: () => waits,
    he: () => (waits === 'pull' && sim?.trick ? sim.trick.leaving().at : { x: 0, y: 0.75, z: 0 }),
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
      const now = sim?.waits ?? null;
      if (now !== waits) {
        waits = now;
        // The crates may have moved since he was thrown.
        see = null;
        way = null;
        stale = now === 'tap';
        listener.onWaits(now);
      }
      // While an animal waits crates may still fall, and what is seen ahead must not stand on them.
      const moves = !!now && !!sim?.restless;
      if (moved && !moves) {
        see = null;
        stale = true;
      }
      moved = moves;
      if (stale) look();
      scene.draw(dt, {
        at: face ? 'face' : back !== null ? 'back' : flies() ? 'fly' : 'home',
        mood,
        aim,
        way,
        between: owed / TICK,
        back: back ?? 0,
        // With no crate left there is nothing to jump for.
        taps:
          sim !== null &&
          sim.left() > 0 &&
          (sim.canJump || (waits === 'tap' && way?.crate != null)),
        slow: pace,
      });
    },
  };
}
