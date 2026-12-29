/**
 * Plays every track of Lallipall's draft ladder (`src/games/lallipall/ladder.ts`) as a player who thinks and as one
 * who does not, prints how often each wins, and writes one win of the first for the unit test:
 * `node scripts/lallipall-ladder.mjs [TRACK|LEVEL...]` after a change of a track or of the physics.
 * The whole ladder takes some five minutes; a few runs at once, each with its own levels, are quicker.
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { createServer } from 'vite';

const FILE = new URL('../src/games/lallipall/__tests__/ladderSolutions.json', import.meta.url);
/** How often each track is played, by each of the two. */
const TIMES = 24;
/** More throws than the track is made for, after which a player is counted as stuck. */
const SPARE = 2;
const only = process.argv.slice(2);
const server = await createServer({
  server: { middlewareMode: true, hmr: false, ws: false },
  appType: 'custom',
  logLevel: 'error',
});
const { createSim, foresight } = await server.ssrLoadModule('/src/games/lallipall/stage/sim.ts');
const { LADDER } = await server.ssrLoadModule('/src/games/lallipall/ladder.ts');
const { withFriends } = await server.ssrLoadModule('/src/games/lallipall/powerTracks.ts');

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
        // With crates in his burrs he is shaken once no more of them come.
        if (sim.who !== 'krastu' || !thinks || (on > 1 && calm > 10)) touched = sim.tap();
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

const down = (sim) => sim.broken.filter(Boolean).length;
/** The track from its beginning: who stood on the stones at each throw, and whether all came down. */
const play = ({ track, choice, way }, thinks) => {
  const spots = track.spots ?? [];
  let placed = spots.map(() => null);
  let laid = withFriends(track, placed);
  const sim = createSim(laid);
  const puts = [];
  let todo = [...way];
  while (sim.left() > 0 && puts.length < track.gold + SPARE) {
    if (todo.length === 0) todo = [...way];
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
    const [left, walls] = [sim.left(), down(sim)];
    flight(sim, nudged(pick(aims), ...(track.short ? [0.05, 0.025] : [0.012, 0.01])), thinks);
    // Nothing came of it: the same once more.
    if (step && sim.left() === left && down(sim) === walls) todo.unshift(step);
  }
  return { done: sim.left() === 0, puts, throws: sim.made() };
};

const share = (plays, test) =>
  `${String(Math.round((plays.filter(test).length / plays.length) * 100)).padStart(3)}%`;
const found = {};
let failed = 0;
for (const rung of LADDER) {
  const { id, gold } = rung.track;
  if (only.length > 0 && !only.includes(String(rung.level)) && !only.includes(id)) continue;
  seed = 7 + LADDER.indexOf(rung);
  const plays = (thinks) => Array.from({ length: TIMES }, () => play(rung, thinks));
  const [thinking, thoughtless] = [plays(true), plays(false)];
  const best = ({ done, throws }) => done && throws.length <= gold;
  const win = thinking.find(best);
  if (win) found[id] = win.throws.map((one, i) => ({ put: win.puts[i], throw: one }));
  else failed++;
  const told = (list) => `${share(list, best)} (+${SPARE}: ${share(list, ({ done }) => done)})`;
  console.log(id.padEnd(6), `${gold} throws, thinks ${told(thinking)}, not ${told(thoughtless)}`);
}
// Read only now, since another run may have written its tracks meanwhile.
const solutions = { ...JSON.parse(readFileSync(FILE, 'utf8')), ...found };
const inOrder = Object.fromEntries(
  LADDER.flatMap(({ track: { id } }) => (solutions[id] ? [[id, solutions[id]]] : [])),
);
writeFileSync(FILE, `${JSON.stringify(inOrder)}\n`);
await server.close();
process.exitCode = failed > 0 ? 1 : 0;
