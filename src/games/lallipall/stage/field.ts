/** Runs the physics by the clock and has it drawn: one throw after another, and what he does between them. */
import type { Flyer } from '../../../engine/lallipall';
import { clamp } from '../../../utils/clamp';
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
  | 'peek'
  | 'resize'
  | 'wear'
  | 'jumper'
  | 'gild'
  | 'bounce'
  | 'feast'
  | 'expect'
  | 'bring'
  | 'open'
  | 'leave'
  | 'cover'
  | 'locate'
  | 'portrait'
  | 'dispose'
> {
  /** Lays a track as the throws made on it have left it, for this one to be thrown; how many crates still stand. */
  lay: (track: Track, throws?: readonly Throw[], who?: Flyer) => number;
  /** Other friends stand on the track; the crates stay as they are. */
  restand: (track: Track) => void;
  /** Only one of them, before the camera. */
  clear: (place: Place, who?: Flyer) => void;
  setMood: (mood: Mood) => void;
  setAim: (aim: Aim | null) => void;
  /** Shows the way past the first bounce too. */
  setPast: (past: boolean) => void;
  /** Lets him go as he is aimed; false when he cannot be thrown now. */
  launch: () => boolean;
  /** The child's tap, and whether it did something. */
  tap: () => boolean;
  /** Who is thrown next, unless one is in the air. */
  cast: (who: Flyer) => void;
  /** Who is thrown. */
  flyer: () => Flyer;
  /** While the time stands still: a point of the screen he is shown; `null` for none. */
  show: (at: { x: number; y: number } | null) => void;
  /** Time goes on, and he goes where he was shown, if he was. */
  go: () => void;
  /** A finger is held at this x of the screen, and she floats towards it; `null` when it is gone. */
  steer: (x: number | null) => void;
  /** The same by a key: -1 to the left, 1 to the right. */
  lean: (side: number | null) => void;
  /** The throws by now, with all the child did in them. */
  made: () => readonly Throw[];
  /** The last throw took no crate down. */
  wasted: () => boolean;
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
/** Pixels to a side of her at which she turns as fast as she can. */
const STEERS = 110;
const SLOW = { lasts: 0.55, pace: 0.35 };
/** The same for a child who is to find the touch, and how long at most. */
const HELP = { lasts: 1.6, pace: 0.22 };

/** One on which a friend is met, so that the child is to find the touch. */
const isHelped = ({ brings, beasts }: Track): boolean =>
  brings !== undefined || beasts.some(({ gives }) => gives);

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
  let who: Flyer = 'lalli';
  let shown: Point | null = null;
  /** To which side she is held, and how much: -1 to 1. */
  let leans: (() => number) | null = null;
  /** On the track of a friend the time goes slowly while a touch would do something, until there was one. */
  let helps = false;
  let helped = 0;
  /** Where he was in the last throw, to be seen as he is aimed anew. */
  let trail: Point[] = [];
  let eager = false;
  const steer = () => {
    sim?.steer(leans && Math.round(clamp(leans(), -1, 1) * 10) / 10);
  };
  /** She goes to the side of her the finger is on, the more so the further off it is. */
  const towards = (x: number) => () => (sim ? (x - scene.locate(sim.body.position).x) / STEERS : 0);
  const hold = (how: (() => number) | null) => {
    leans = how;
    if (how) helped = HELP.lasts;
    steer();
  };
  const cast = (next: Flyer) => {
    who = next;
    scene.cast(next);
  };

  const rest = () => {
    aim = null;
    way = null;
    owed = 0;
    slow = 0;
    back = null;
    shown = null;
    leans = null;
    helped = 0;
  };
  const flies = () => sim !== null && sim.phase !== 'wait';
  const look = () => {
    see ??= sim && foresight(sim);
    if (waits === 'point') way = shown && see ? see.darts(shown) : null;
    else if (waits === 'tap') way = see?.sent() ?? null;
    else way = aim && see ? see.thrown(aim, past, who) : null;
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
      const flying = sim.phase === 'fly' && !sim.trick && !sim.waits;
      if (sim.track.short && flying && sim.flown % 5 === 0 && sim.left() > 0) {
        const { x, y, z } = sim.body.position;
        trail.push({ x, y, z });
      }
      for (const event of sim.events()) {
        scene.react(event);
        if (event.what === 'smash') see = null;
        // Liisu and Krästu have no use for a touch too soon, and it is not for the next friend.
        if (event.what === 'gains' && !sim.fresh) eager = false;
        if (event.what === 'gone') {
          see = null;
          if (event.left === 0 && !calm) slow = SLOW.lasts;
        }
        listener.onEvent(event);
        if (event.what !== 'still') continue;
        see = null;
        back = 0;
        scene.trail(sim.left() > 0 ? trail : []);
        listener.onStill(sim.left());
      }
    }
  };

  return {
    ...scene,
    lay: (track, throws = [], next = 'lalli') => {
      rest();
      face = false;
      past = false;
      see = null;
      mood = 'waits';
      sim = createSim(track);
      sim.replay(throws);
      waits = sim.waits;
      helps = isHelped(track);
      trail = [];
      scene.trail([]);
      scene.lay(sim, track.place);
      cast(next);
      return sim.left();
    },
    restand: (track) => {
      if (!sim || flies() || back !== null) return;
      sim.restand(track.beasts);
      helps = isHelped(track);
      see = null;
      stale = true;
      scene.restand();
    },
    clear: (place, next = 'lalli') => {
      rest();
      sim = null;
      see = null;
      face = true;
      scene.lay(null, place);
      cast(next);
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
      if (!sim || !aim || (flies() && waits !== 'pull')) return false;
      const pulled = aim;
      rest();
      eager = false;
      // From an animal it is still the same throw.
      if (!flies()) {
        trail = [];
        scene.trail([]);
      }
      sim.launch(pulled, who);
      return true;
    },
    tap: () => {
      if (!sim?.tap()) {
        // Touched a moment too soon, on the friend's head or just off it: it counts once it can.
        eager = !!sim && (sim.trick ? !!sim.track.beasts[sim.trick.index]!.gives : sim.fresh);
        return false;
      }
      eager = false;
      helped = HELP.lasts;
      return true;
    },
    cast: (next) => {
      if (flies() || back !== null) return;
      cast(next);
      see = null;
      stale = true;
    },
    flyer: () => who,
    show: (at) => {
      shown = at && waits === 'point' ? scene.under(at.x, at.y) : null;
      stale = true;
    },
    go: () => {
      if (!sim || !shown || waits !== 'point') return;
      sim.point(shown);
      shown = null;
      way = null;
    },
    steer: (x) => hold(x === null ? null : towards(x)),
    lean: (side) => hold(side === null ? null : () => side),
    made: () => sim?.made() ?? [],
    wasted: () =>
      !!sim && sim.thrown > 0 && sim.crates.every(({ goneIn }) => goneIn !== sim!.thrown),
    waits: () => waits,
    he: () => (waits === 'pull' && sim?.trick ? sim.trick.leaving().at : { x: 0, y: 0.75, z: 0 }),
    crates: () =>
      (sim?.crates ?? []).flatMap(({ goneIn, body: { position: p } }) =>
        goneIn === null && p.y > WATER ? [{ x: p.x, y: p.y, z: p.z }] : [],
      ),
    frame: (dt) => {
      const slows = helps && helped < HELP.lasts && !!sim?.touchIsBest && sim.left() > 0;
      if (slows) helped += dt;
      const pace = waits === 'point' ? 0 : slow > 0 ? SLOW.pace : slows ? HELP.pace : 1;
      slow -= dt;
      steer();
      if (eager && sim?.canTouch && sim.fresh) {
        eager = false;
        sim.tap();
      }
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
          (sim.canTouch || (waits === 'tap' && way?.crate != null)),
        slow: pace,
      });
    },
  };
}
