import { describe, expect, it } from 'vitest';
import { createField } from '../stage/field';
import { createSim, foresight, type SimEvent, type Throw } from '../stage/sim';
import { DUELS, HIGH, TRACKS, trackOf, type Track } from '../tracks';
import SOLUTIONS from './solutions.json';
import { stillScene } from './stillScene';

const solutions: Readonly<Record<string, readonly Throw[]>> = SOLUTIONS;

describe('the tracks', () => {
  // The throws are found by scripts/lallipall-solutions.mjs, after a change of a track or of the physics.
  it.each(TRACKS.map((track) => [track.id, track] as const))('%s can be cleared', (id, track) => {
    const throws = solutions[id]!;
    expect(throws.length).toBeLessThanOrEqual(track.throws);
    const sim = createSim(track);
    sim.replay(throws);
    expect(sim.left()).toBe(0);
  });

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

describe('a stand too high for a throw', () => {
  const high = TRACKS.filter(({ stands }) => stands.every(({ top }) => top === HIGH));
  /** How many crates a throw knocks down, and whether an animal or a bouncer sent him on. */
  const thrown = (track: Track, pull: number, turn: number) => {
    const sim = createSim(track);
    const all = sim.left();
    sim.launch({ pull, turn });
    let sent = false;
    while (sim.phase !== 'wait') {
      sim.tick();
      sent ||= sim.events().some(({ what }) => what === 'boing' || what === 'trick');
    }
    return { sent, down: all - sim.left() };
  };

  it.each(high.map((track) => [track.id, track] as const))(
    '%s needs an animal or a bouncer',
    (_, track) => {
      const throws = [0.1, 0.25, 0.4, 0.55, 0.7, 0.85, 1].flatMap((pull) =>
        [-0.3, -0.15, 0, 0.15, 0.3].map((turn) => thrown(track, pull, turn)),
      );
      expect(throws.filter(({ sent, down }) => !sent && down > 0)).toEqual([]);
      const sent = throws.filter((one) => one.sent);
      expect(sent.length).toBeGreaterThan(2);
      expect(sent.filter(({ down }) => down > 0).length).toBeGreaterThan(sent.length * 0.6);
    },
  );
});

describe('a crate on the ice', () => {
  it('is down on a heap of others too, once it is off the stand', () => {
    const track = trackOf('ice-8-later');
    const sim = createSim(track);
    sim.replay([
      { aim: { pull: 0.39, turn: 0.37 }, jumps: [] },
      { aim: { pull: 0.32, turn: -0.11 }, jumps: [] },
      { aim: { pull: 0.25, turn: 0.3 }, jumps: [] },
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

describe('a throw', () => {
  const track = trackOf('bog-5');
  const aim = { pull: 0.4, turn: -0.1 };
  const JUMP = 60;

  /** Plays it by a clock of so many pictures a second. */
  const played = (fps: number) => {
    const heard: SimEvent[] = [];
    let home = false;
    const field = createField(
      stillScene(),
      {
        onEvent: (event) => heard.push(event),
        onStill: () => undefined,
        onHome: () => {
          home = true;
        },
      },
      false,
    );
    field.lay(track);
    field.setAim(aim);
    field.launch();
    while (!home) {
      field.frame(1 / fps);
      expect(heard.length).toBeLessThan(5000);
    }
    return { heard, crates: field.crates() };
  };

  it('ends the same on a slow phone and on a fast one', () => {
    const slow = played(30);
    expect(played(60)).toEqual(slow);
    expect(played(120)).toEqual(slow);
  });

  it('ends the same when it is played again from what is kept of it', () => {
    const live = createSim(track);
    live.launch(aim);
    let jumped = false;
    while (live.phase !== 'wait') {
      if (live.flown === JUMP) jumped = live.jump();
      live.tick();
    }
    const again = createSim(track);
    again.replay([{ aim, jumps: jumped ? [JUMP] : [] }]);
    const stand = (sim: typeof live) =>
      sim.crates.map(({ body: { position }, goneIn }) => [position.toArray(), goneIn]);
    expect(stand(again)).toEqual(stand(live));
  });

  it('is heard once on a bouncer, however long he touches it', () => {
    const sim = createSim(trackOf('beach-7'));
    sim.launch({ pull: 0.2, turn: -0.2 });
    while (sim.phase !== 'wait') sim.tick();
    expect(sim.events().filter(({ what }) => what === 'boing')).toHaveLength(1);
  });

  it('is let go only while he waits, and jumps once', () => {
    const sim = createSim(trackOf('bog-1'));
    expect(sim.jump()).toBe(false);
    sim.launch({ pull: 1, turn: 0.7 });
    sim.launch({ pull: 0, turn: 0 });
    expect(sim.thrown).toBe(1);
    while (sim.flown < 20) sim.tick();
    expect(sim.jump()).toBe(true);
    expect(sim.jump()).toBe(false);
  });
});

describe('the dots', () => {
  it('end at what he meets first, and with the lamp go on past the water', () => {
    const see = foresight(createSim(trackOf('bog-1')));
    const short = { pull: 0, turn: 0.6 };
    expect(see(short).hit?.on).toBe('water');
    expect(see(short, true).points.length).toBeGreaterThan(see(short).points.length);
    expect(see({ pull: 0.45, turn: 0 }).hit?.on).toBe('crate');
  });

  it('leave the field as it is', () => {
    const [seen, unseen] = [createSim(trackOf('bog-2')), createSim(trackOf('bog-2'))];
    foresight(seen)({ pull: 0.8, turn: 0 }, true);
    const throws = solutions['bog-2']!;
    seen.replay(throws);
    unseen.replay(throws);
    expect(seen.body.position.toArray()).toEqual(unseen.body.position.toArray());
    expect(seen.left()).toBe(unseen.left());
  });
});
