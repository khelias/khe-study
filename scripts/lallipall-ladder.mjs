/**
 * Plays every track of Lallipall's map (`src/games/lallipall/ladder.ts`) as a player who thinks and as one
 * who does not, prints how often each wins, how many crates fall a throw, how many of them break and how many
 * of those with a surprise are opened, and writes one win of the first for the unit test:
 * `node scripts/lallipall-ladder.mjs [--look] [TRACK|LEVEL...]` after a change of a track or of the physics;
 * `--look` writes nothing. A track won by the weakest pull straight ahead is marked, since it asks nothing.
 * The whole ladder takes some five minutes; a few runs at once, each with its own levels, are quicker.
 * `--helpers` puts every animal and friend to the same tasks instead: the mean share of the crates one throw at
 * them brings down, so that each has something only they do. `--choices` prints how many of the ways to fill the
 * stones of a track bring three stars, kept for all its throws: with nearly all of them the choice is none.
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { createServer } from 'vite';

const FILE = new URL('../src/games/lallipall/__tests__/ladderSolutions.json', import.meta.url);
/** How often each track is played, by each of the two. */
const TIMES = 24;
/** More throws than the track is made for, after which a player is counted as stuck. */
const SPARE = 2;
/** Ticks that no more crates come on Krästu's burrs, after which he is shaken. */
const CALM = 60;
const FEW = 3;
const looks = process.argv.includes('--look');
const only = process.argv.slice(2).filter((arg) => !arg.startsWith('--'));
const server = await createServer({
  server: { middlewareMode: true, hmr: false, ws: false },
  appType: 'custom',
  logLevel: 'error',
});
const { createSim, foresight } = await server.ssrLoadModule('/src/games/lallipall/stage/sim.ts');
const { FRIENDS } = await server.ssrLoadModule('/src/engine/lallipall.ts');
const { LADDER } = await server.ssrLoadModule('/src/games/lallipall/ladder.ts');
const { friend, withFriends } = await server.ssrLoadModule('/src/games/lallipall/powerTracks.ts');

const { beast, gate, HIGH, stand, tower, wall, whole } = await server.ssrLoadModule(
  '/src/games/lallipall/tracks.ts',
);

let seed = 1;
const random = () => (seed = (seed * 1664525 + 1013904223) >>> 0) / 2 ** 32;
const pick = (list) => list[Math.floor(random() * list.length)];
/** A hand is never quite where it is meant to be. */
const slip = () => Math.sqrt(-2 * Math.log(random() + 1e-9)) * Math.cos(2 * Math.PI * random());
const clamp = (value, low, high) => Math.max(low, Math.min(high, value));
const nudged = ({ pull, turn }, byPull, byTurn) => ({
  pull: clamp(pull + slip() * byPull, 0.05, 1),
  turn: turn + slip() * byTurn,
});
const standing = (sim) =>
  sim.crates.filter(({ goneIn }) => goneIn === null).map(({ body }) => body.position);
const steps = (from, to, by) =>
  Array.from({ length: Math.floor((to - from) / by + 1.001) }, (_, i) => from + i * by);
const PULLS = steps(0.08, 1, 0.06);
const WEAKEST = 0.05;

/** From an animal: at a crate that lights up. */
const pullsAgain = (sim) => {
  const see = foresight(sim);
  const all = steps(0.2, 1, 0.1).flatMap((pull) =>
    steps(-0.7, 0.7, 0.1).map((turn) => ({ pull, turn })),
  );
  const good = all.filter((aim) => see.thrown(aim, true).crate !== null);
  sim.launch(nudged(pick(good.length > 0 ? good : all), 0.02, 0.02));
};
/** Muki is shown the lowest of the highest crates, or just any. */
const points = (sim, thinks) => {
  const all = sim.crates.filter(({ goneIn }) => goneIn === null);
  const high = Math.max(...all.map(({ low }) => low));
  const [first] = all
    .filter(({ low }) => low === high)
    .sort((a, b) => a.body.position.y - b.body.position.y);
  const { x, y, z } = (thinks ? first : pick(all))?.body.position ?? { x: 12, y: 1, z: 0 };
  sim.point({ x, y, z });
};
/** Liisu goes for the nearest crate ahead. */
const steers = (sim) => {
  const { x, z } = sim.body.position;
  const { x: vx, z: vz } = sim.body.velocity;
  const off = (one) => {
    const turn = Math.atan2(one.z - z, one.x - x) - Math.atan2(vz, vx);
    return Math.atan2(Math.sin(turn), Math.cos(turn));
  };
  const [near] = standing(sim)
    .filter((one) => Math.abs(off(one)) < 1.2)
    .sort((a, b) => Math.hypot(a.x - x, a.z - z) - Math.hypot(b.x - x, b.z - z));
  sim.steer(near ? clamp(Math.round(off(near) * 20) / 10, -1, 1) : 0);
};

/** One throw, with all that the child does in the air. */
const flight = (sim, aim, thinks) => {
  sim.launch(aim);
  /** Ticks after a skill is there that the finger comes. */
  const late = 9 + Math.floor(random() * 36);
  let since = -1;
  let touched = false;
  let waited = 0;
  let stuck = 0;
  let calm = 0;
  for (let i = 0; sim.phase !== 'wait' && i < 9000; i++) {
    if (since >= 0) since++;
    if (sim.waits === 'pull') {
      if (waited++ >= 200 || !sim.restless) pullsAgain(sim);
    } else if (sim.waits === 'tap') {
      if (thinks ? sim.trick.holds && random() < 0.08 : random() < 0.01) sim.tap();
    } else if (sim.waits === 'point') points(sim, thinks);
    else if (since >= late && sim.phase === 'fly' && !sim.trick) {
      if (sim.who === 'liisu') {
        if ((sim.floating !== null || sim.canTouch) && sim.flown % 6 === 0) steers(sim);
      } else if (!touched && sim.canTouch) {
        const on = sim.crates.filter(({ held }) => held === 'stuck').length;
        calm = on === stuck ? calm + 1 : 0;
        stuck = on;
        if (sim.who !== 'krastu' || !thinks || calm > CALM) touched = sim.tap();
      }
    }
    sim.tick();
    for (const { what } of sim.events()) {
      if (what !== 'gains') continue;
      since = 0;
      touched = false;
    }
  }
};

/** The aims a child would let go at, by what the dots show, and what each goes to. */
const seen = (sim) => {
  const see = foresight(sim);
  const { stands, beasts, bouncers } = sim.track;
  const ways = [...stands, ...beasts, ...bouncers].flatMap(({ x, z }) =>
    [-0.05, 0, 0.05].map((off) => Math.round((Math.atan2(z, x) + off) * 100) / 100),
  );
  return [...new Set(ways)].flatMap((turn) =>
    PULLS.flatMap((pull) => {
      const { hit } = see.thrown({ pull, turn }, true);
      if (hit?.on === 'beast') return [{ pull, turn, to: `b${hit.index}` }];
      if (hit?.on === 'bouncer') return [{ pull, turn, to: `u${hit.index}` }];
      if (hit?.on !== 'crate') return [];
      const far = stands.map(({ x, z }) => Math.hypot(x - hit.at.x, z - hit.at.z));
      return [{ pull, turn, to: `d${far.indexOf(Math.min(...far))}` }];
    }),
  );
};
/** Of these the ones that go where the step says, first of all straight at its middle. */
const aimsFor = (all, { stands, beasts }, to) => {
  const there = all.filter((aim) => aim.to === to);
  const { x, z } = (to[0] === 'b' ? beasts : stands)[+to.slice(1)];
  const middle = there.filter(
    ({ turn }) => Math.abs(turn - Math.atan2(z, x)) <= (to[0] === 'b' ? 0.11 : 0.06),
  );
  return [middle, there, all, [{ pull: 0.5, turn: 0 }]].find((list) => list.length > 0);
};

/** What the dots show is the same while the same friends, crates and walls stand. */
const known = new Map();
const seenAt = (sim) => {
  const crates = sim.crates.map(({ goneIn }) => goneIn === null);
  const key = JSON.stringify([sim.track.id, sim.track.beasts, crates, sim.broken]);
  if (!known.has(key)) known.set(key, seen(sim));
  return known.get(key);
};

const sum = (list, of) => list.reduce((all, one) => all + of(one), 0);
const down = (sim) => sim.broken.filter(Boolean).length;
/** The track from its beginning: who stood on the stones at each throw, and whether all came down. */
const play = ({ track, choice, way }, thinks, weakest = false) => {
  const spots = track.spots ?? [];
  let placed = spots.map(() => null);
  let laid = withFriends(track, placed);
  const sim = createSim(laid);
  const held = sim.crates.filter(({ holds }) => holds).length;
  const puts = [];
  let todo = [...way];
  const standOf = track.stands.flatMap(({ rows }, i) => Array(sum(rows, (row) => row)).fill(i));
  const standOn = () => sim.crates.map(({ goneIn }, i) => (goneIn === null ? standOf[i] : null));
  /** The stands each step has brought crates down from: with those empty he does not take it again. */
  const from = new Map();
  const again = () => {
    const full = new Set(standOn());
    const left = way.filter((step) => !from.has(step) || from.get(step).some((i) => full.has(i)));
    return left.length > 0 ? left : [...way];
  };
  while (sim.left() > 0 && puts.length < track.gold + SPARE) {
    // With only a few left after all of the way, he throws straight at one if he can.
    const few =
      todo.length === 0 && sim.left() <= FEW && seenAt(sim).find(({ to }) => to[0] === 'd');
    if (todo.length === 0) todo = few ? [{ at: few.to }] : again();
    const step = thinks ? todo.shift() : null;
    const mixed = [...choice].sort(() => random() - 0.5);
    placed = thinks ? (step.put ?? placed) : spots.map((_, i) => mixed[i] ?? null);
    laid = withFriends(track, placed);
    sim.restand(laid.beasts);
    puts.push(placed);
    const all = seenAt(sim);
    const at = (spot) =>
      laid.beasts.length -
      placed.filter(Boolean).length +
      placed.slice(0, spot).filter(Boolean).length;
    const to = step && (step.at[0] === 's' ? `b${at(+step.at.slice(1))}` : step.at);
    const aims = to ? aimsFor(all, laid, to) : all.length > 0 ? all : [{ pull: 0.5, turn: 0 }];
    const [left, walls, stood] = [sim.left(), down(sim), standOn()];
    const aim = nudged(pick(aims), ...(track.short ? [0.05, 0.025] : [0.012, 0.01]));
    flight(sim, weakest ? { pull: WEAKEST, turn: 0 } : aim, thinks && !weakest);
    const now = standOn();
    const fell = stood.filter((i, crate) => i !== null && now[crate] === null);
    if (step && fell.length > 0) from.set(step, [...(from.get(step) ?? []), ...fell]);
    // Nothing came of it: the same once more.
    if (step && sim.left() === left && down(sim) === walls) todo.unshift(step);
  }
  const broke = sim.crates.filter(({ wear }) => wear === 'broken').length;
  const stays = standOn().filter((i) => i !== null);
  return {
    done: sim.left() === 0,
    stays,
    puts,
    throws: sim.made(),
    broke,
    crates: sim.crates.length,
    held,
    opened: held - sim.crates.filter(({ holds }) => holds).length,
  };
};

const share = (plays, test) =>
  `${String(Math.round((plays.filter(test).length / plays.length) * 100)).padStart(3)}%`;

const three = [tower(10, 0, 3), tower(13, 0, 3), tower(16, 0, 3)];
/** What stands there, and how far off the helper is. */
const TASKS = {
  line: { stands: three },
  sides: { stands: [tower(12, -3, 3), tower(12.6, 0, 3), tower(12, 3, 3)] },
  'low wall': {
    stands: [tower(12, -1, 3), tower(12, 1, 3)],
    walls: [wall(9, 0, 3.6, 2.4)],
  },
  'tall wall': {
    stands: [tower(13.5, -1, 3), tower(13.5, 1, 3)],
    walls: [wall(9.6, 0, 4.2, 5)],
  },
  high: { stands: [tower(13, 0, 3, HIGH)] },
  castle: { stands: [stand(13, 0, 1.7, 0, [3, 3, 2, 1])] },
  'narrow wall': {
    stands: [tower(14, -0.5, 3), tower(14, 0.8, 3)],
    walls: [wall(10, 0, 1.7, 5)],
  },
  spread: {
    stands: [tower(10.5, 0, 4, 0.4), tower(15.5, -4, 3), tower(17, 0, 3), tower(15.5, 4, 3)],
  },
  behind: {
    stands: [tower(9, 1.6, 3), tower(9, -1.6, 3)],
    walls: [wall(7, 0, 3.4, 2.6)],
    x: 14,
  },
  hurdles: { stands: three, walls: [wall(11.5, 0, 2, 1.6), wall(14.5, 0, 2, 1.6)] },
  stairs: { stands: [tower(9.4, 0, 3, 0.4), tower(12.6, 0.4, 3, 2.2), tower(15.8, 0, 3, 4)] },
  gates: {
    stands: [tower(9.4, 0, 4, 1), ...gate(13.6, 2), ...gate(16.4, 2), ...gate(19.2, 2)],
  },
  'heap first': {
    stands: [
      stand(9.4, 0, 1.25, 1.6, [2, 2]),
      tower(14, -1.4, 3),
      tower(14.6, 0, 3),
      tower(14, 1.4, 3),
    ],
  },
};
const { REACH } = await server.ssrLoadModule('/src/games/lallipall/stage/measures.ts');
const ANIMALS = Object.keys(REACH);
const printHelpers = () => {
  const names = Object.keys(TASKS);
  console.log(''.padEnd(9), ...names.map((name) => name.padStart(11)));
  for (const who of [...ANIMALS, ...FRIENDS]) {
    const shares = Object.values(TASKS).map(({ x = 5.6, ...laid }) => {
      seed = 11;
      const helper = ANIMALS.includes(who) ? beast(who, x, 0) : friend(who, x, 0);
      const track = whole('beach', 'task', { ...laid, beasts: [helper] });
      const aims = seen(createSim(track)).filter(({ to }) => to === 'b0');
      if (aims.length === 0) return 0;
      const plays = Array.from({ length: TIMES }, (_, i) => {
        const sim = createSim(track);
        flight(sim, nudged(aims[(i * 7) % aims.length], 0.012, 0.01), true);
        return 1 - sim.left() / sim.crates.length;
      });
      return sum(plays, (one) => one) / TIMES;
    });
    console.log(who.padEnd(9), ...shares.map((one) => `${Math.round(one * 100)}%`.padStart(11)));
  }
};

/** A way is one filling of the stones; it wins with three stars in half of the plays. */
const CHOICES = { plays: 8, most: 40 };
const printChoices = ({ track, choice, way }) => {
  const { id, gold, beasts, spots = [] } = track;
  const all = spots.reduce(
    (ways) =>
      ways.flatMap((put) =>
        [...choice.filter((one) => !put.includes(one)), null].map((one) => [...put, one]),
      ),
    [[]],
  );
  seed = 3;
  const ways = all.sort(() => random() - 0.5).slice(0, CHOICES.most);
  const shares = ways.map((put) => {
    const ats = [
      ...put.flatMap((one, i) => (one ? [`s${i}`] : [])),
      ...beasts.map((_, i) => `b${i}`),
    ];
    // Whichever of them he is thrown at first.
    const orders =
      ats.length > 0 ? ats.map((first) => [first, ...ats.filter((at) => at !== first)]) : [['d0']];
    const wins = orders.map((order) => {
      const rung = { track, choice, way: order.map((at) => ({ put, at })) };
      const plays = Array.from({ length: CHOICES.plays }, () => play(rung, true));
      return plays.filter(({ done, throws }) => done && throws.length <= gold).length;
    });
    return { put, share: Math.max(...wins) / CHOICES.plays };
  });
  const wins = shares.filter(({ share }) => share >= 0.5).sort((a, b) => b.share - a.share);
  const told = (put) => put.map((one) => one?.slice(0, 2) ?? '-').join('+');
  console.log(
    id.padEnd(6),
    `${wins.length} of ${ways.length} ways win${wins.length * 2 > ways.length ? ', TOO MANY' : ''}; meant ${way.map(({ put = [], at }) => `${told(put)}@${at}`).join(' ')};`,
    wins
      .slice(0, 8)
      .map(({ put, share }) => `${told(put)} ${Math.round(share * 100)}%`)
      .join(', '),
  );
};

const asked = LADDER.filter(
  ({ level, track }) =>
    only.length === 0 || only.includes(String(level)) || only.includes(track.id),
);
const [helps, chooses] = ['--helpers', '--choices'].map((flag) => process.argv.includes(flag));
if (helps) printHelpers();
if (chooses) for (const rung of asked) if (rung.track.spots?.length) printChoices(rung);
const found = {};
let failed = 0;
for (const rung of helps || chooses ? [] : asked) {
  const { id, gold } = rung.track;
  seed = 7 + LADDER.indexOf(rung);
  const plays = (thinks) => Array.from({ length: TIMES }, () => play(rung, thinks));
  const [thinking, thoughtless] = [plays(true), plays(false)];
  const best = ({ done, throws }) => done && throws.length <= gold;
  const win = thinking.find(best);
  if (win) found[id] = win.throws.map((one, i) => ({ put: win.puts[i], throw: one }));
  else failed++;
  const weak = Array.from({ length: 6 }, () => play(rung, true, true)).some(best);
  const fell = sum(thinking, ({ crates, stays }) => crates - stays.length);
  const aThrow = (fell / sum(thinking, ({ throws }) => throws.length)).toFixed(1);
  const broke = Math.round((sum(thinking, (one) => one.broke) / fell) * 100);
  const held = sum(thinking, (one) => one.held);
  const opened = Math.round((sum(thinking, (one) => one.opened) / held) * 100);
  const told = (list) => `${share(list, best)} (+${SPARE}: ${share(list, ({ done }) => done)})`;
  console.log(
    id.padEnd(6),
    `${gold} throws, thinks ${told(thinking)}, not ${told(thoughtless)},`,
    `${String(thinking[0].crates).padStart(2)} crates, ${aThrow} a throw, ${broke}% broken${held ? `, ${opened}% opened` : ''}${weak ? ', WEAKEST PULL WINS' : ''}`,
  );
  if (!looks) continue;
  const stays = rung.track.stands.map((_, i) =>
    sum(thinking, (one) => one.stays.filter((at) => at === i).length),
  );
  if (stays.some(Boolean)) console.log('       crates left on each stand, of all plays:', ...stays);
}
if (!looks && !helps && !chooses) {
  // Read only now, since another run may have written its tracks meanwhile.
  const solutions = { ...JSON.parse(readFileSync(FILE, 'utf8')), ...found };
  const inOrder = Object.fromEntries(
    LADDER.flatMap(({ track: { id } }) => (solutions[id] ? [[id, solutions[id]]] : [])),
  );
  writeFileSync(FILE, `${JSON.stringify(inOrder)}\n`);
}
await server.close();
process.exitCode = failed > 0 ? 1 : 0;
