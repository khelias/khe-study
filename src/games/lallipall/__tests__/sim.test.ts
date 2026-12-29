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
import { FRIENDS, type Friend } from '../../../engine/lallipall';
import {
  beast,
  DUELS,
  gate,
  HIGH,
  stand,
  tower,
  wall,
  whole,
  type Beast,
  type Place,
  type Surprise,
  type Track,
} from '../tracks';
import { FRIEND_TRACKS, trackOf, TRACKS } from './oldTracks';
import { LADDER } from '../ladder';
import { friend, withFriends, type Placed } from '../powerTracks';
import LADDER_SOLUTIONS from './ladderSolutions.json';
import SOLUTIONS from './solutions.json';
import { CRATE, RADIUS, TICK } from '../stage/measures';
import { stillScene } from './stillScene';

// Whole throws are played here, and GitHub's machine takes ten times as long over them as a laptop.
vi.setConfig({ testTimeout: 30_000 });

const solutions: Readonly<Record<string, readonly Throw[]>> = SOLUTIONS as Record<string, Throw[]>;

const ALL = [...TRACKS, ...FRIEND_TRACKS];
const places = (sim: Sim) =>
  sim.crates.map(({ body: { position }, goneIn }) => [position.toArray(), goneIn]);

const standsAlone = (_: string, track: Track) => {
  const sim = createSim(track);
  const all = sim.left();
  for (const { body } of sim.crates) body.wakeUp();
  // Backwards, where nobody stands.
  sim.launch({ pull: 0, turn: Math.PI });
  while (sim.phase !== 'wait') sim.tick();
  expect(sim.left()).toBe(all);
};

describe('the tracks', () => {
  // The throws are found by scripts/lallipall-solutions.mjs, after a change of a track or of the physics.
  it.each(ALL.map((track) => [track.id, track] as const))(
    '%s can be cleared for gold',
    (id, track) => {
      const throws = solutions[id]!;
      expect(throws.length).toBeLessThanOrEqual(track.gold);
      const sim = createSim(track);
      sim.replay(throws);
      expect(sim.left()).toBe(0);
    },
  );

  it.each([...ALL, ...Object.values(DUELS)].map((track) => [track.id, track] as const))(
    '%s stands by itself',
    standsAlone,
  );
});

describe('the ladder', () => {
  const ways = LADDER_SOLUTIONS as Record<string, { put: Placed; throw: Throw }[]>;

  // Found by scripts/lallipall-ladder.mjs, after a change of a track or of the physics.
  it.each(LADDER.map((rung) => [rung.track.id, rung] as const))(
    '%s can be cleared for three balls with the friends it offers',
    (id, { track, choice }) => {
      const throws = ways[id]!;
      expect(throws.length).toBeLessThanOrEqual(track.gold);
      const sim = createSim(track);
      for (const { put, throw: made } of throws) {
        const stand = put.filter((one) => one !== null);
        expect(choice).toEqual(expect.arrayContaining(stand));
        expect(new Set(stand).size).toBe(stand.length);
        sim.restand(withFriends(track, put).beasts);
        sim.replay([made]);
      }
      expect(sim.left()).toBe(0);
      // Also one that Krästu had flung is let go as it breaks.
      const broken = sim.crates.filter(({ wear }) => wear === 'broken');
      expect(broken.filter(({ held, goneIn }) => held !== null || goneIn === null)).toEqual([]);
    },
  );

  it.each(LADDER.map(({ track }) => [track.id, track] as const))(
    '%s stands by itself',
    standsAlone,
  );
});

describe('a friend on a track of the ladder', () => {
  it('is there once, since the scene has one of each', () => {
    for (const { track, choice } of LADDER) {
      const there = track.beasts.flatMap(({ gives }) => gives ?? []);
      const all = track.spots ? [...there, ...choice] : there;
      expect(new Set(all).size).toBe(all.length);
    }
  });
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

/** A track of the map, or of the game before it. */
const laidAs = (id: string): Track =>
  LADDER.find(({ track }) => track.id === id)?.track ?? trackOf(id);

const FROM_FROG: Aim = { pull: 0.8, turn: 0.18 };
/** Plays it by a clock of so many pictures a second; a crane lets him go by itself. */
const playedOn = (track: Track, aim: Aim, fps: number) => {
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
  field.lay(track);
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

describe('a crate that is hit', () => {
  const heardOn = (track: Track, aim: Aim) => {
    const sim = createSim(track);
    const all = sim.left();
    sim.launch(aim);
    const heard: SimEvent[] = [];
    while (sim.phase !== 'wait') {
      sim.tick();
      heard.push(...sim.events());
    }
    return { sim, all, heard };
  };
  /** The hare kicks him through the towers in a row. */
  const KICKED: Aim = { pull: 0.4, turn: 0 };

  it('cracks from a plain throw, and stays', () => {
    const { sim, heard } = heardOn(laidAs('l1-1'), { pull: 0.5, turn: 0 });
    expect(heard.some(({ what }) => what === 'broke')).toBe(false);
    expect(sim.crates.map(({ wear }) => wear)).toContain('cracked');
  });

  it.each(['l4-1', 'l4-3'])('breaks when an animal has sent him on, and is down once: %s', (id) => {
    const { sim, all, heard } = heardOn(laidAs(id), KICKED);
    const of = (kind: 'broke' | 'gone') =>
      heard.flatMap((event) => (event.what === kind ? [event.crate] : []));
    expect(of('broke').length).toBeGreaterThan(1);
    for (const crates of [of('broke'), of('gone')])
      expect(new Set(crates).size).toBe(crates.length);
    expect(of('gone')).toEqual(expect.arrayContaining(of('broke')));
    // What two play for is counted by these, one a crate.
    expect(of('gone')).toHaveLength(all - sim.left());
    const lefts = heard.flatMap((event) => (event.what === 'gone' ? [event.left] : []));
    expect(lefts[lefts.length - 1]).toBe(sim.left());
  });

  it('lets him fly on through it', () => {
    const { sim } = heardOn(laidAs('l4-3'), KICKED);
    const { stands } = laidAs('l4-3');
    // All that stood in the row, and not the tower at its side.
    expect(sim.left()).toBe(stands[stands.length - 1]!.rows.length);
  });

  it('is hit too when it comes right after another that has left the world', () => {
    // The world counts who touches whom by their places in its list, which move up then.
    const { sim } = heardOn(laidAs('l3-1'), KICKED);
    expect(sim.left()).toBe(0);
  });

  it('is no longer in the way of the next throw, nor of the dots', () => {
    const { sim } = heardOn(laidAs('l4-3'), KICKED);
    const straight = { pull: 0.8, turn: 0.12 };
    const see = foresight(sim);
    const first = see.thrown(straight, true);
    expect(first.hit?.on).not.toBe('crate');
    expect(see.thrown(straight, true)).toEqual(first);
    expect(first.crate).toBeNull();
  });

  it('is not cracked by the dots', () => {
    const sim = createSim(laidAs('l4-3'));
    const see = foresight(sim);
    const first = see.thrown(KICKED, true);
    expect(see.thrown(KICKED, true)).toEqual(first);
    expect(sim.crates.every(({ wear }) => wear === 'whole')).toBe(true);
  });

  it('is as worn when the throws are played again', () => {
    const { sim } = heardOn(laidAs('l4-3'), KICKED);
    const again = createSim(laidAs('l4-3'));
    again.replay(sim.made());
    expect(places(again)).toEqual(places(sim));
    expect(again.crates.map(({ wear }) => wear)).toEqual(sim.crates.map(({ wear }) => wear));
  });
});

const SURPRISES: readonly Surprise[] = ['balls', 'frog', 'spring'];
describe('a crate with a question mark', () => {
  /** Three towers in a row, with it in the middle of the first. */
  const row = (what: Surprise | null, place: Place = 'beach'): Track => {
    const first = stand(9, 0, 0.72, -0.1, [1, 1, 1]);
    return whole(place, 'surprise', {
      stands: [
        what ? { ...first, holds: { crate: 1, what } } : first,
        stand(11, 1.6, 0.72, -0.1, [1, 1]),
        stand(11, -1.6, 0.72, -0.1, [1, 1]),
      ],
    });
  };
  const AT: Aim = { pull: 0.55, turn: 0 };
  const flown = (sim: Sim, aim: Aim) => {
    const heard: SimEvent[] = [];
    let ticks = 0;
    sim.launch(aim);
    for (; sim.phase !== 'wait'; ticks++) {
      sim.tick();
      heard.push(...sim.events());
      expect(ticks).toBeLessThan(5000);
    }
    return heard;
  };
  const opens = (heard: readonly SimEvent[]) => heard.filter(({ what }) => what === 'opens');

  it.each(SURPRISES)('opens once, and all of it is gone before the next throw: %s', (what) => {
    const sim = createSim(row(what));
    const all = sim.left();
    const heard = flown(sim, AT);
    expect(opens(heard)).toEqual([expect.objectContaining({ holds: what })]);
    expect(sim.crates.some(({ holds }) => holds)).toBe(false);
    expect([sim.little, sim.frogs]).toEqual([[], []]);
    const gone = heard.flatMap((event) => (event.what === 'gone' ? [event.crate] : []));
    expect(new Set(gone).size).toBe(gone.length);
    expect(gone).toHaveLength(all - sim.left());
    expect(opens(flown(sim, AT))).toEqual([]);
  });

  it.each(SURPRISES)('brings down more than a plain one: %s', (what) => {
    const [plain, full] = [createSim(row(null)), createSim(row(what))];
    flown(plain, AT);
    flown(full, AT);
    expect(full.left()).toBeLessThan(plain.left());
  });

  it('opens when it only falls', () => {
    const sim = createSim(row('spring'));
    const { body } = sim.crates[1]!;
    body.position.set(9, 1, 3);
    body.wakeUp();
    // Away from all of them.
    expect(opens(flown(sim, { pull: 0.1, turn: -0.6 }))).toHaveLength(1);
  });

  it.each(['beach', 'ice'] as const)(
    'opens where it is flung to, not on the burrs: %s',
    (place) => {
      const sim = createSim(row('spring', place));
      sim.launch(AT, 'krastu');
      const heard: SimEvent[] = [];
      let carried = false;
      while (sim.phase !== 'wait') {
        if (sim.crates[1]!.held === 'stuck') {
          carried = true;
          expect(sim.crates[1]!.holds).toBe('spring');
        }
        sim.tick();
        heard.push(...sim.events());
      }
      expect(carried).toBe(true);
      expect(opens(heard)).toHaveLength(1);
    },
  );

  it.each(SURPRISES)('leaves nothing in the air when it opens late: %s', (what) => {
    const sim = createSim(row(what));
    sim.launch({ pull: 0.1, turn: -0.6 });
    while (sim.phase === 'fly') sim.tick();
    // It comes down when the throw is all but over.
    const { body } = sim.crates[1]!;
    body.position.set(9, 34, 1.4);
    body.wakeUp();
    const heard: SimEvent[] = [];
    let speeds: number[] = [];
    while (sim.phase !== 'wait') {
      speeds = sim.crates.map((crate) => crate.body.velocity.length());
      sim.tick();
      heard.push(...sim.events());
    }
    expect(opens(heard)).toHaveLength(1);
    const standing = speeds.filter((_, i) => sim.crates[i]!.goneIn === null);
    for (const speed of standing) expect(speed).toBeLessThan(0.3);
  });

  it('is gone through to its end while the frog waits for a pull', () => {
    const sim = createSim({ ...row('balls'), beasts: [beast('frog', 6, -4)] });
    sim.launch({ pull: 0.5, turn: 0 });
    let opened = false;
    for (let i = 0; i < 2000 && sim.waits !== 'pull'; i++) {
      // Into its mouth just as the little balls are out.
      if (opened) sim.body.position.set(6, 0.9, -4);
      sim.tick();
      opened ||= sim.little.length > 0;
    }
    expect(sim.waits).toBe('pull');
    expect(sim.little.length).toBeGreaterThan(0);
    for (let i = 0; i < 400; i++) sim.tick();
    expect(sim.little).toHaveLength(0);
  });

  it('has a frog that lands on the crate it breaks', () => {
    const sim = createSim(row('frog'));
    sim.launch(AT);
    let landings = 0;
    while (sim.phase !== 'wait') {
      const [frog] = sim.frogs;
      sim.tick();
      const heard = sim.events();
      if (!heard.some(({ what }) => what === 'leaps')) continue;
      for (const event of heard)
        if (event.what === 'broke') {
          landings++;
          const { x, y, z } = event.at;
          expect(Math.hypot(x - frog!.x, y - frog!.y, z - frog!.z)).toBeLessThan(CRATE);
        }
    }
    expect(landings).toBeGreaterThan(0);
  });

  it.each(SURPRISES)('ends the same when the throws are played again: %s', (what) => {
    const live = createSim(row(what));
    flown(live, AT);
    flown(live, { pull: 0.6, turn: 0.15 });
    const again = createSim(row(what));
    again.replay(live.made());
    expect(places(again)).toEqual(places(live));
  });

  it.each(SURPRISES)('ends the same on a slow phone and on a fast one: %s', (what) => {
    const slow = playedOn(row(what), AT, 30);
    expect(opens(slow.heard)).toHaveLength(1);
    expect(playedOn(row(what), AT, 60)).toEqual(slow);
    expect(playedOn(row(what), AT, 120)).toEqual(slow);
  });

  it('is not opened by the dots', () => {
    const [seen, unseen] = [createSim(row('balls')), createSim(row('balls'))];
    const see = foresight(seen);
    const first = see.thrown(AT, true);
    expect(see.thrown(AT, true)).toEqual(first);
    expect(seen.crates[1]!.holds).toBe('balls');
    expect(flown(seen, AT)).toEqual(flown(unseen, AT));
  });
});

/** A tower to grow by, and then two on each side of the way. */
const GIANT = whole('beach', 'giant', {
  stands: [tower(8, 0, 4), ...gate(12.5, 2), ...gate(15.5, 2)],
});
/** Each tick of a throw that `helper` sends on, with nobody touching but to pull him from the frog. */
const watched = (track: Track, see: (sim: Sim, heard: readonly SimEvent[]) => void) => {
  const sim = createSim(track);
  sim.launch({ pull: 0.3, turn: 0 });
  for (let ticks = 0; sim.phase !== 'wait'; ticks++) {
    expect(ticks).toBeLessThan(6000);
    if (sim.waits === 'pull') sim.launch(FROM_FROG);
    sim.tick();
    see(sim, sim.events());
  }
  return sim;
};

describe('the hare', () => {
  const STAIRS = [tower(9.4, 0, 3, 0.4), tower(12.6, 0.4, 3, 2.2), tower(15.8, 0, 3, 4)];
  const stairs = whole('beach', 'stairs', { stands: STAIRS, beasts: [beast('hare', 5.6, 0)] });

  it('sends him from the top of one tower to the next', () => {
    const highest: number[] = [];
    let before = 9;
    const sim = watched(stairs, ({ body: { position, velocity }, trick }) => {
      // Down on a tower, and up again.
      if (!trick && before < -2 && velocity.y > 2) highest.push(position.y);
      before = trick ? 9 : velocity.y;
    });
    expect(highest[1]!).toBeGreaterThan(highest[0]! + 1.5);
    expect(sim.left()).toBeLessThanOrEqual(3);
  });

  it('turns him no more than a little in all his leaps', () => {
    const curved = [10, 13, 16, 19].map((x, i) => tower(x, [0.5, 1.6, 3.4, 5.8][i]!, 2));
    const met = whole('beach', 'curved', { stands: curved, beasts: [beast('hare', 5.6, 0)] });
    let most = 0;
    watched(met, ({ body: { velocity }, trick, phase }) => {
      if (phase === 'fly' && !trick && velocity.x > 1)
        most = Math.max(most, Math.atan2(velocity.z, velocity.x));
    });
    expect(most).toBeGreaterThan(0);
    expect(most).toBeLessThan(0.4);
  });

  it.each(['bog', 'ice'] as const)('lets him leap four times and no more: %s', (place) => {
    let up = 0;
    let before = 0;
    watched(
      whole(place, 'far', { stands: [tower(30, 9, 1)], beasts: [beast('hare', 5.6, 0)] }),
      ({ body: { velocity }, trick }) => {
        if (!trick && velocity.y > 7 && before < velocity.y - 2) up++;
        before = trick ? 0 : velocity.y;
      },
    );
    expect(up).toBeGreaterThan(1);
    expect(up).toBeLessThanOrEqual(4);
  });
});

describe('one with a skill', () => {
  it('has it for after the hare, not for the leaps', () => {
    const beasts = [friend('nunnu', 5.2, 0), beast('hare', 12.5, 0)];
    let leaping = false;
    let fresh = 0;
    let up = 0;
    let before = 0;
    watched(
      whole('beach', 'both', { stands: [tower(16.5, 0, 3), tower(20.5, 0, 3)], beasts }),
      (sim) => {
        const { velocity } = sim.body;
        if (sim.trick?.beast === 'hare' && !sim.track.beasts[sim.trick.index]!.gives)
          leaping = true;
        if (leaping && !sim.trick && velocity.y > 7 && before < velocity.y - 2) up++;
        if (leaping && !sim.trick && up < 4 && sim.fresh) fresh++;
        before = sim.trick ? 0 : velocity.y;
      },
    );
    expect(leaping).toBe(true);
    expect(fresh).toBe(0);
  });
});

describe('Krästu', () => {
  const grownOn = (more: Partial<Track>) => ({
    ...GIANT,
    beasts: [friend('krastu', 5.2, 0)],
    ...more,
  });

  it('makes him grow by each crate, and he is himself again after a shake', () => {
    const sim = createSim(GIANT);
    sim.launch({ pull: 0.55, turn: 0 }, 'krastu');
    let most = 1;
    for (; !sim.canTouch; sim.tick()) {
      expect(sim.grown).toBeGreaterThanOrEqual(most);
      most = sim.grown;
    }
    expect(most).toBeGreaterThan(1.5);
    expect(sim.tap()).toBe(true);
    expect(sim.grown).toBe(1);
  });

  it('is never larger than there is room by a wall', () => {
    const walls = [{ x: 11, z: 0, half: 3, top: 5 }];
    const inWall: number[] = [];
    watched(grownOn({ walls }), ({ body: { position: at }, grown, trick, phase }) => {
      if (trick || phase !== 'fly') return;
      const away = Math.hypot(
        Math.max(0, Math.abs(at.x - 11) - 0.55),
        Math.max(0, Math.abs(at.z) - 3),
        Math.max(0, at.y - 5),
      );
      inWall.push(RADIUS * grown - away);
    });
    expect(Math.max(...inWall)).toBeLessThan(0.1);
  });

  it.each(['frog', 'hare', 'moose', 'bear', 'crane', 'hedgehog'] as const)(
    'is as large after an animal as before it: %s',
    (kind) => {
      let large = 1;
      let after = 0;
      const met = grownOn({ beasts: [friend('krastu', 5.2, 0), beast(kind, 11, 0)] });
      watched(met, ({ trick, grown, phase }) => {
        if (phase !== 'fly') return;
        if (trick && !after && grown > 1) large = grown;
        if (!trick && large > 1) after ||= grown;
      });
      expect(large).toBeGreaterThan(1);
      expect(after).toBeGreaterThanOrEqual(large);
    },
  );

  it('rolls on over a long water to the next gate', () => {
    const sim = watched(grownOn({ stands: [tower(8, 0, 4), ...gate(24, 2)] }), () => {});
    expect(sim.crates.slice(4).some(({ goneIn }) => goneIn !== null)).toBe(true);
  });

  it('rolls on as fast from an animal that had him for long, and up over a low edge', () => {
    const met = grownOn({
      stands: [tower(8, 0, 4), ...gate(31, 1)],
      beasts: [friend('krastu', 5.2, 0), beast('hedgehog', 16, 0)],
    });
    let rolls = false;
    let furthest = 0;
    const after: number[] = [];
    watched(met, ({ body: { position, velocity }, trick, phase }) => {
      if (phase !== 'fly' || position.x < 23 || trick) return;
      // Down on the water for the first time.
      rolls ||= position.y < 0.3 && velocity.y > -1;
      if (rolls && position.x < 29) after.push(velocity.x);
      furthest = Math.max(furthest, position.x);
    });
    expect(Math.min(...after)).toBeGreaterThan(8);
    expect(furthest).toBeGreaterThan(31);
  });

  it('counts each crate once, also those that he flings from his burrs', () => {
    const sim = createSim(GIANT);
    sim.launch({ pull: 0.55, turn: 0 }, 'krastu');
    const gone: number[] = [];
    while (sim.phase !== 'wait') {
      if (sim.canTouch) sim.tap();
      sim.tick();
      gone.push(...sim.events().flatMap((one) => (one.what === 'gone' ? [one.crate] : [])));
    }
    expect(gone.length).toBeGreaterThan(3);
    expect(new Set(gone).size).toBe(gone.length);
    expect(sim.crates.length - sim.left()).toBe(gone.length);
  });

  it.each([-4, 4])('does not steer for a tower he was not thrown at: %d', (z) => {
    let most = 0;
    const stands = [tower(8, 0, 4), tower(24, z, 3)];
    watched(grownOn({ stands }), ({ body: { velocity }, trick, phase, grown }) => {
      if (phase !== 'fly' || trick || grown === 1 || velocity.x < 1) return;
      most = Math.max(most, Math.abs(Math.atan2(velocity.z, velocity.x)));
    });
    expect(most).toBeLessThan(0.3);
  });

  it('can be shaken when the crates that are left are out of his reach', () => {
    const stands = [tower(8, 0, 1), tower(14, 0, 2, 7)];
    let could = false;
    const sim = watched(grownOn({ stands }), ({ who, canTouch }) => {
      could ||= who === 'krastu' && canTouch;
    });
    expect(sim.left()).toBe(2);
    expect(could).toBe(true);
  });

  it('leaps from the hare as one who is small, and is touched only after the last leap', () => {
    let up = 0;
    let before = 0;
    let could = false;
    const met = grownOn({ beasts: [friend('krastu', 5.2, 0), beast('hare', 11, 0)] });
    watched(met, ({ body: { velocity }, trick, grown, canTouch, phase }) => {
      if (phase !== 'fly' || grown === 1) return;
      if (trick) could = false;
      else if (velocity.y > 7.5 && before < velocity.y - 2) {
        up++;
        expect(could).toBe(false);
      }
      could ||= canTouch;
      before = trick ? 0 : velocity.y;
    });
    expect(up).toBeGreaterThan(1);
  });

  it('is himself again as one of three, and the crates fly off him', () => {
    const met = grownOn({ beasts: [friend('krastu', 5.2, 0), friend('ossu', 11, 0)] });
    const sim = createSim(met);
    sim.launch({ pull: 0.3, turn: 0 });
    let large = 1;
    while (sim.who !== 'ossu' || !sim.canTouch) {
      expect(sim.phase).toBe('fly');
      large = Math.max(large, sim.grown);
      sim.tick();
    }
    expect(large).toBeGreaterThan(1);
    expect(sim.tap()).toBe(true);
    expect(sim.grown).toBe(1);
    expect(sim.crates.some(({ held }) => held === 'stuck')).toBe(false);
  });

  it('goes through a wall in the helmet as large as he is', () => {
    const walls = [wall(14.5, 0, 3, 5)];
    const met = [friend('krastu', 5.2, 0), friend('nunnu', 11, 0)];
    let through = 0;
    const sim = watched(grownOn({ beasts: met, walls }), ({ grown }, heard) => {
      if (heard.some(({ what }) => what === 'smash')) through = grown;
    });
    expect(through).toBeGreaterThan(1);
    expect(sim.broken[0]).toBe(true);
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
  ['l4-3', { pull: 0.4, turn: 0 }],
];
const tracksWith = (beast: Beast) =>
  TRACKS.filter(({ beasts }) => beasts.some((one) => one.beast === beast));

describe('a throw', () => {
  const played = (id: string, aim: Aim, fps: number) => playedOn(laidAs(id), aim, fps);

  it.each(MEETS)('ends the same on a slow phone and on a fast one: %s', (id, aim) => {
    const slow = played(id, aim, 30);
    expect(slow.heard.some(({ what }) => what === 'trick')).toBe(true);
    expect(played(id, aim, 60)).toEqual(slow);
    expect(played(id, aim, 120)).toEqual(slow);
  });

  it.each(MEETS)('ends the same when it is played again from what is kept of it: %s', (id, aim) => {
    const taps: number[] = [];
    const pulls: Again[] = [];
    const live = createSim(laidAs(id));
    live.launch(aim);
    while (live.phase !== 'wait') {
      if (live.waits === 'pull') {
        pulls.push({ at: live.flown, aim: FROM_FROG });
        live.launch(FROM_FROG);
      } else if (live.canTouch || live.trick?.holds) {
        taps.push(live.flown);
        live.tap();
      }
      live.tick();
    }
    const again = createSim(laidAs(id));
    again.replay([{ aim, taps, again: pulls }]);
    expect(taps.length + pulls.length).toBeGreaterThan(0);
    expect(places(again)).toEqual(places(live));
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
    while (!sim.canTouch) sim.tick();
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

describe('the friends', () => {
  const aim: Aim = { pull: 0.55, turn: 0 };
  /**
   * One throw, with a touch as soon as it does something: Liisu is steered to the left and later let
   * fall, and Muki is shown a place. It stops where `until` says.
   */
  const thrown = (track: Track, who: Friend, until = (sim: Sim) => sim.phase === 'wait') => {
    const sim = createSim(track);
    sim.launch(aim, who);
    let begun = 0;
    for (let ticks = 0; !until(sim); ticks++) {
      expect(ticks).toBeLessThan(6000);
      if (sim.waits === 'point') sim.point({ x: 11, y: 1, z: 1 });
      else if (sim.waits === 'pull') sim.launch(FROM_FROG);
      else if (who !== 'liisu') {
        if (sim.canTouch) sim.tap();
      } else if (sim.floating !== null) {
        if (sim.flown - begun > 60) sim.steer(null);
      } else if (sim.canTouch && begun === 0) {
        begun = sim.flown;
        sim.steer(-0.4);
      }
      sim.tick();
    }
    return sim;
  };
  const TOUCHED: Readonly<Record<Friend, SimEvent['what']>> = {
    nunnu: 'charge',
    ossu: 'split',
    liisu: 'float',
    krastu: 'shake',
    muki: 'dart',
  };

  /** For Krästu one with more crates than he has burrs, or he has nothing left to shake them at. */
  const trackFor = (who: Friend) => (who === 'krastu' ? GIANT : trackOf('beach-1'));

  it.each(FRIENDS)('a throw of %s ends the same when it is played again', (who) => {
    const track = trackFor(who);
    const live = thrown(track, who);
    expect(live.events().map(({ what }) => what)).toContain(TOUCHED[who]);
    const again = createSim(track);
    again.replay(live.made());
    expect(again.phase).toBe('wait');
    expect(places(again)).toEqual(places(live));
    expect(again.made()).toEqual(live.made());
  });

  it.each(FRIENDS)('a throw of %s left half-way is played to its end', (who) => {
    const track = trackFor(who);
    const touched = (sim: Sim) => sim.events().some(({ what }) => what === TOUCHED[who]);
    const live = thrown(track, who, touched);
    const again = createSim(track);
    again.replay(live.made());
    while (live.phase !== 'wait') live.tick();
    expect(places(again)).toEqual(places(live));
  });

  it('Muki waits again with the time stopped, and then goes where he is shown', () => {
    const track = trackOf('beach-1');
    const live = thrown(track, 'muki', (sim) => sim.waits === 'point');
    const again = createSim(track);
    again.replay(live.made());
    expect(again.waits).toBe('point');
    for (const sim of [live, again]) {
      sim.point({ x: 11, y: 1, z: 0 });
      while (sim.phase !== 'wait') sim.tick();
    }
    expect(places(again)).toEqual(places(live));
  });

  it.each(FRIENDS)('%s flies the same on a slow phone and on a fast one', (who) => {
    const played = (fps: number) => {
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
      field.lay(trackFor(who), [], who);
      field.setAim(aim);
      field.launch();
      // Half a tick, so that what the child does thirty times a second falls between two ticks at every pace.
      field.frame(TICK / 2);
      for (let frame = 0; !home; frame++) {
        const at = (frame * 30) / fps;
        if (Number.isInteger(at) && at > 14) {
          if (who === 'liisu') field.lean(at < 40 ? -0.5 : null);
          else if (field.waits() === 'point') {
            field.show({ x: 0, y: 0 });
            field.go();
          } else field.tap();
        }
        field.frame(1 / fps);
        expect(frame).toBeLessThan(9000);
      }
      return { heard, crates: field.crates(), throws: field.made() };
    };
    const slow = played(30);
    expect(slow.heard.map(({ what }) => what)).toContain(TOUCHED[who]);
    expect(played(60)).toEqual(slow);
    expect(played(120)).toEqual(slow);
  });

  it.each(FRIEND_TRACKS.map((track) => [track.id, track] as const))(
    'the time that slows for a touch changes nothing of the flight: %s',
    (_, track) => {
      const played = (fps: number) => {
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
        field.lay(track, [], track.brings ?? track.best);
        field.setAim(aim);
        field.launch();
        let frames = 0;
        for (; !home; frames++) {
          if (field.waits() === 'pull') {
            field.setAim(FROM_FROG);
            field.launch();
          }
          field.frame(1 / fps);
          expect(frames).toBeLessThan(9000);
        }
        return { heard, crates: field.crates(), seconds: frames / fps };
      };
      const slow = played(30);
      for (const fps of [60, 120]) {
        const { seconds, ...rest } = played(fps);
        expect(rest).toEqual({ heard: slow.heard, crates: slow.crates });
        expect(seconds).toBeCloseTo(slow.seconds, 0);
      }
    },
  );

  it('Muki does not stop the time once the last crate is down', () => {
    const sim = createSim(trackOf('bog-1'));
    sim.launch({ pull: 0.45, turn: 0 }, 'muki');
    while (sim.left() > 0) sim.tick();
    expect(sim.phase).toBe('fly');
    while (sim.phase === 'fly') {
      expect(sim.tap()).toBe(false);
      sim.tick();
    }
  });

  it.each([
    ['bog-1', { pull: 0.6, turn: 0 }],
    ['bog-1-later', { pull: 0.3, turn: -0.2 }],
  ] as const)('no crate Krästu has shaken off hangs in the air: %s', (id, from) => {
    const sim = createSim(trackOf(id));
    sim.launch(from, 'krastu');
    while (sim.phase !== 'wait') {
      if (sim.flown >= 140 && sim.canTouch) sim.tap();
      sim.tick();
    }
    for (let i = 0; i < 3 / TICK; i++) sim.tick();
    for (const { body, goneIn } of sim.crates)
      if (goneIn !== null) expect(body.position.y).toBeLessThan(0);
  });

  it('none of the three Ossu becomes sinks through the ice', () => {
    for (const id of ['ice-1', 'friend-ossu']) {
      const sim = createSim(trackOf(id));
      sim.launch({ pull: 0.2, turn: 0 }, 'ossu');
      while (sim.phase !== 'wait') {
        if (sim.canTouch) sim.tap();
        sim.tick();
        for (const { position } of sim.balls) expect(position.y).toBeGreaterThan(-0.8);
      }
    }
  });

  it('the lamp shows the way of Nunnu on through the walls, each time', () => {
    const real = createSim(trackOf('choose-1'));
    const see = foresight(real);
    const way = see.thrown({ pull: 0.6, turn: 0 }, true, 'nunnu');
    expect(Math.max(...way.points.map(({ x }) => x))).toBeGreaterThan(9);
    expect(see.thrown({ pull: 0.6, turn: 0 }, true, 'nunnu')).toEqual(way);
    expect(
      Math.max(...see.thrown({ pull: 0.6, turn: 0 }, true).points.map(({ x }) => x)),
    ).toBeLessThan(7);
    expect(real.broken).toEqual([false, false, false]);
  });

  it.each(FRIENDS)('%s can be thrown on every track', (who) => {
    for (const track of TRACKS) {
      const sim = thrown(track, who);
      expect(sim.left()).toBeLessThanOrEqual(sim.crates.length);
      expect(sim.thrown).toBe(1);
      for (const { body } of sim.crates) expect(Number.isFinite(body.position.y)).toBe(true);
    }
  });
});
