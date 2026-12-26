import { describe, expect, it, vi } from 'vitest';
import { createField } from '../stage/field';
import {
  createSim,
  foresight,
  type Again,
  type Aim,
  type Sim,
  type SimEvent,
  type Throw,
} from '../stage/sim';
import { DUELS, HIGH, TRACKS, trackOf, type Beast, type Track } from '../tracks';
import SOLUTIONS from './solutions.json';
import { TICK } from '../stage/measures';
import { stillScene } from './stillScene';

// Whole throws are played here, and GitHub's machine takes ten times as long over them as a laptop.
vi.setConfig({ testTimeout: 30_000 });

const solutions: Readonly<Record<string, readonly Throw[]>> = SOLUTIONS;

describe('the tracks', () => {
  // The throws are found by scripts/lallipall-solutions.mjs, after a change of a track or of the physics.
  it.each(TRACKS.map((track) => [track.id, track] as const))(
    '%s can be cleared for gold',
    (id, track) => {
      const throws = solutions[id]!;
      expect(throws.length).toBeLessThanOrEqual(track.gold);
      const sim = createSim(track);
      sim.replay(throws);
      expect(sim.left()).toBe(0);
    },
  );

  it.each([...TRACKS, ...Object.values(DUELS)].map((track) => [track.id, track] as const))(
    '%s stands by itself',
    (_, track) => {
      const sim = createSim(track);
      const all = sim.left();
      for (const { body } of sim.crates) body.wakeUp();
      // Backwards, where nobody stands.
      sim.launch({ pull: 0, turn: Math.PI });
      while (sim.phase !== 'wait') sim.tick();
      expect(sim.left()).toBe(all);
    },
  );
});

describe('a stand too high for a throw, with a bouncer', () => {
  const high = TRACKS.filter(
    ({ stands, bouncers }) => bouncers.length > 0 && stands.every(({ top }) => top === HIGH),
  );
  /** How many crates a throw knocks down, and whether a bouncer sent him on. */
  const thrown = (track: Track, pull: number, turn: number) => {
    const sim = createSim(track);
    const all = sim.left();
    sim.launch({ pull, turn });
    let sent = false;
    while (sim.phase !== 'wait') {
      sim.tick();
      sent ||= sim.events().some(({ what }) => what === 'boing');
    }
    return { sent, down: all - sim.left() };
  };

  it.each(high.map((track) => [track.id, track] as const))('%s needs it', (_, track) => {
    const throws = [0.1, 0.25, 0.4, 0.55, 0.7, 0.85, 1].flatMap((pull) =>
      [-0.3, -0.15, 0, 0.15, 0.3].map((turn) => thrown(track, pull, turn)),
    );
    expect(throws.filter(({ sent, down }) => !sent && down > 0)).toEqual([]);
    const sent = throws.filter((one) => one.sent);
    expect(sent.length).toBeGreaterThan(2);
    expect(sent.filter(({ down }) => down > 0).length).toBeGreaterThan(sent.length * 0.55);
  });
});

describe('a crate on the ice', () => {
  it('is down on a heap of others too, once it is off the stand', () => {
    const track = trackOf('ice-1');
    const sim = createSim(track);
    sim.replay([
      { aim: { pull: 0.6, turn: -0.15 }, taps: [] },
      { aim: { pull: 0.54, turn: 0.16 }, taps: [] },
    ]);
    const { x, z, radius } = track.stands[0]!;
    const beside = sim.crates.filter(
      ({ body: { position } }) => Math.hypot(position.x - x, position.z - z) > radius,
    );
    expect(beside.some(({ body, low }) => body.position.y > low)).toBe(true);
    expect(beside.filter(({ goneIn }) => goneIn === null)).toEqual([]);
    expect(sim.left()).toBe(0);
  });
});

/** A throw to each animal, and one from the frog's mouth. */
const MEETS: [string, Aim][] = [
  ['bog-2', { pull: 0.4, turn: 0 }],
  ['bog-3', { pull: 0.4, turn: 0 }],
  ['bog-6', { pull: 0.4, turn: 0 }],
  ['ice-2', { pull: 0.4, turn: 0 }],
  ['beach-2', { pull: 0.4, turn: 0 }],
  ['beach-6', { pull: 0.58, turn: 0 }],
];
const FROM_FROG: Aim = { pull: 0.8, turn: 0.18 };
const tracksWith = (beast: Beast) =>
  TRACKS.filter(({ beasts }) => beasts.some((one) => one.beast === beast));

describe('a throw', () => {
  /** Plays it by a clock of so many pictures a second; a crane lets him go by itself. */
  const played = (id: string, aim: Aim, fps: number) => {
    const heard: SimEvent[] = [];
    let home = false;
    const field = createField(
      stillScene(),
      {
        onEvent: (event) => heard.push(event),
        onStill: () => undefined,
        onWaits: () => undefined,
        onHome: () => {
          home = true;
        },
      },
      false,
    );
    field.lay(trackOf(id));
    field.setAim(aim);
    field.launch();
    for (let frame = 0; !home; frame++) {
      if (field.waits() === 'pull') {
        field.setAim(FROM_FROG);
        field.launch();
      }
      field.frame(1 / fps);
      expect(frame).toBeLessThan(5000);
    }
    return { heard, crates: field.crates() };
  };

  it.each(MEETS)('ends the same on a slow phone and on a fast one: %s', (id, aim) => {
    const slow = played(id, aim, 30);
    expect(slow.heard.some(({ what }) => what === 'trick')).toBe(true);
    expect(played(id, aim, 60)).toEqual(slow);
    expect(played(id, aim, 120)).toEqual(slow);
  });

  it.each(MEETS)('ends the same when it is played again from what is kept of it: %s', (id, aim) => {
    const taps: number[] = [];
    const pulls: Again[] = [];
    const live = createSim(trackOf(id));
    live.launch(aim);
    while (live.phase !== 'wait') {
      if (live.waits === 'pull') {
        pulls.push({ at: live.flown, aim: FROM_FROG });
        live.launch(FROM_FROG);
      } else if (live.canJump || live.trick?.holds) {
        taps.push(live.flown);
        live.tap();
      }
      live.tick();
    }
    const again = createSim(trackOf(id));
    again.replay([{ aim, taps, again: pulls }]);
    expect(taps.length + pulls.length).toBeGreaterThan(0);
    const stand = (sim: Sim) =>
      sim.crates.map(({ body: { position }, goneIn }) => [position.toArray(), goneIn]);
    expect(stand(again)).toEqual(stand(live));
  });

  it('is heard once on a bouncer, however long he touches it', () => {
    const sim = createSim(trackOf('beach-7'));
    sim.launch({ pull: 0.3, turn: -0.2 });
    while (sim.phase !== 'wait') sim.tick();
    expect(sim.events().filter(({ what }) => what === 'boing')).toHaveLength(1);
  });

  it('is let go only while he waits, and jumps once', () => {
    const sim = createSim(trackOf('bog-1'));
    expect(sim.tap()).toBe(false);
    sim.launch({ pull: 1, turn: 0.7 });
    sim.launch({ pull: 0, turn: 0 });
    expect(sim.thrown).toBe(1);
    while (!sim.canJump) sim.tick();
    expect(sim.flown).toBeGreaterThan(20);
    expect(sim.tap()).toBe(true);
    expect(sim.tap()).toBe(false);
  });
});

describe('an animal that has him', () => {
  const beasts = TRACKS.filter((one) => one.beasts.length > 0 && !one.id.endsWith('-later'));

  it.each(beasts.map((track) => [track.id, track] as const))(
    'moves him without a leap, however he came: %s',
    (_, track) => {
      let had = 0;
      let furthest = 0;
      for (const pull of [0.2, 0.3, 0.4, 0.58, 0.75])
        for (const turn of [-0.3, -0.2, -0.05, 0.1, 0.25]) {
          const sim = createSim(track);
          sim.launch({ pull, turn });
          while (sim.phase !== 'wait' && !sim.waits) {
            const { x, y, z } = sim.body.position;
            const before = sim.trick;
            sim.tick();
            const { x: nx, y: ny, z: nz } = sim.body.position;
            if (!before) continue;
            had++;
            furthest = Math.max(furthest, Math.hypot(nx - x, ny - y, nz - z));
          }
        }
      expect(had).toBeGreaterThan(0);
      expect(furthest).toBeLessThan(0.6);
    },
  );

  it('asks for nothing once the last crate is down', () => {
    for (const id of ['bog-2', 'beach-2']) {
      const sim = createSim(trackOf(id));
      sim.launch({ pull: 0.4, turn: 0 });
      while (!sim.waits) sim.tick();
      // They fall just then.
      for (const { body } of sim.crates) {
        body.wakeUp();
        body.position.set(20, 0, body.position.z);
        body.velocity.set(0, -2, 0);
      }
      for (let i = 0; i < 40 * 90 && sim.phase !== 'wait'; i++) sim.tick();
      expect(sim.left()).toBe(0);
      expect([sim.waits, sim.phase]).toEqual([null, 'wait']);
    }
  });
});

describe('an animal that waits for the child', () => {
  const settle = (sim: Sim) => {
    while (sim.phase !== 'wait') sim.tick();
  };
  /** The track with him at the animal. */
  const heldOn = ({ id }: Track, aim: Aim) => {
    const sim = createSim(trackOf(id));
    sim.launch(aim);
    while (!sim.waits && sim.phase !== 'wait') sim.tick();
    return sim;
  };
  /** An aim that brings him to it. */
  const to = (track: Track, waits: Sim['waits']) =>
    [0.2, 0.28, 0.36, 0.44]
      .flatMap((pull) => [-0.3, -0.2, -0.1, 0, 0.1, 0.2, 0.3].map((turn) => ({ pull, turn })))
      .find((aim) => heldOn(track, aim).waits === waits)!;

  it.each(tracksWith('frog').map((track) => [track.id, track] as const))(
    'the frog holds him until he is pulled back, and a crate that is lit is hit: %s',
    (_, track) => {
      const aim = to(track, 'pull');
      const held = heldOn(track, aim);
      const at = held.flown;
      for (let i = 0; i < 500; i++) held.tick();
      expect(held.waits).toBe('pull');
      expect(held.flown - at).toBeLessThan(200);

      const see = foresight(held);
      const lit = [0.4, 0.6, 0.8, 1]
        .flatMap((pull) => [-0.6, -0.4, -0.2, 0, 0.2, 0.4, 0.6].map((turn) => ({ pull, turn })))
        .filter((again) => see.thrown(again, false).crate !== null);
      expect(lit.length).toBeGreaterThan(0);
      for (const again of lit) {
        const sim = heldOn(track, aim);
        sim.launch(again);
        settle(sim);
        expect(sim.left()).toBeLessThan(sim.crates.length);
      }
    },
  );

  it.each(tracksWith('crane').map((track) => [track.id, track] as const))(
    'a tap for the crane while a crate is lit brings one down, and it lets him go by itself: %s',
    (_, track) => {
      const aim = to(track, 'tap');
      const long = heldOn(track, aim);
      const see = foresight(long);
      const lit: number[] = [];
      while (long.waits) {
        if (long.flown % 30 === 0 && see.sent()?.crate != null) lit.push(long.flown);
        long.tick();
      }
      expect(long.flown).toBeLessThan(15 / TICK);
      expect(lit.length).toBeGreaterThan(2);
      for (const at of lit) {
        const sim = heldOn(track, aim);
        while (sim.flown < at) sim.tick();
        expect(sim.tap()).toBe(true);
        settle(sim);
        expect(sim.left()).toBeLessThan(sim.crates.length);
      }
    },
  );

  it('is there again for a child who left the throw open', () => {
    const track = trackOf('bog-2');
    const held = heldOn(track, solutions['bog-2']![0]!.aim);
    const again = createSim(track);
    again.replay([{ aim: solutions['bog-2']![0]!.aim, taps: [] }]);
    expect(again.waits).toBe('pull');
    expect(again.flown).toBe(held.flown);
    again.launch(solutions['bog-2']![0]!.again![0]!.aim);
    settle(again);
    expect(again.left()).toBe(0);
  });
});

describe('the dots', () => {
  it('end at what he meets first, and with the lamp go on past the water', () => {
    const see = foresight(createSim(trackOf('bog-1')));
    const short = { pull: 0, turn: 0.6 };
    expect(see.thrown(short, false).hit?.on).toBe('water');
    expect(see.thrown(short, true).points.length).toBeGreaterThan(
      see.thrown(short, false).points.length,
    );
    // Also once the lamp has shown a way to its very end.
    expect(see.thrown({ pull: 0.55, turn: 0 }, false).hit?.on).toBe('crate');
  });

  it('are the same each time for the same aim, and end where the throw goes', () => {
    const real = createSim(trackOf('ice-4'));
    const see = foresight(real);
    for (const pull of [0.3, 0.5, 0.56, 0.6, 0.7]) {
      const aim = { pull, turn: 0.2 };
      const first = see.thrown(aim, true);
      expect(see.thrown(aim, true)).toEqual(first);
      const sim = createSim(trackOf('ice-4'));
      sim.launch(aim);
      const ends = first.points[first.points.length - 1]!;
      let near = Infinity;
      while (sim.phase === 'fly') {
        sim.tick();
        const { x, y, z } = sim.body.position;
        near = Math.min(near, Math.hypot(x - ends.x, y - ends.y, z - ends.z));
      }
      expect(near).toBeLessThan(0.05);
    }
  });

  it('leave the field as it is', () => {
    const [seen, unseen] = [createSim(trackOf('bog-2')), createSim(trackOf('bog-2'))];
    foresight(seen).thrown({ pull: 0.8, turn: 0 }, true);
    const throws = solutions['bog-2']!;
    seen.replay(throws);
    unseen.replay(throws);
    expect(seen.body.position.toArray()).toEqual(unseen.body.position.toArray());
    expect(seen.left()).toBe(unseen.left());
  });
});
