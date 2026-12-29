/**
 * Finds throws that clear every track of Lallipall for a golden crate and writes them for the unit test,
 * which only plays them: `node scripts/lallipall-solutions.mjs [TRACK...]` after a change of a track or of the physics.
 * A place's name stands for its tracks; three places at once take about two minutes.
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { createServer } from 'vite';

const FILE = new URL('../src/games/lallipall/__tests__/solutions.json', import.meta.url);
const only = process.argv.slice(2);
const server = await createServer({
  server: { middlewareMode: true, hmr: false, ws: false },
  appType: 'custom',
  logLevel: 'error',
});
const { createSim } = await server.ssrLoadModule('/src/games/lallipall/stage/sim.ts');
const { TRACKS } = await server.ssrLoadModule('/src/games/lallipall/tracks.ts');
const { FRIEND_TRACKS } = await server.ssrLoadModule('/src/games/lallipall/friends.ts');
const ALL = [...TRACKS, ...FRIEND_TRACKS];

const round = (value) => Math.round(value * 100) / 100;
const steps = (from, to, by) =>
  Array.from({ length: Math.floor((to - from) / by + 1.001) }, (_, i) => round(from + i * by));
const aims = (pulls, turns) => pulls.flatMap((pull) => turns.map((turn) => ({ pull, turn })));
const FIRST = aims(steps(0.2, 1, 0.08), steps(-0.44, 0.44, 0.08));
/** From a frog's mouth. */
const AGAIN = aims(steps(0.25, 1, 0.15), steps(-0.7, 0.7, 0.1));
/** Ticks: a tap on the way there, and on a crane's bill. */
const JUMPS = [60, 95];
const SENDS = steps(30, 400, 14);

const after = (track, throws) => {
  const sim = createSim(track);
  sim.replay(throws);
  return sim;
};
/** An animal that has him waits: with this throw left open, how it can go on. */
const waitsAfter = (track, before, aim) => {
  const sim = after(track, before);
  sim.launch(aim);
  while (sim.phase !== 'wait' && !sim.waits) sim.tick();
  return sim.waits && { by: sim.waits, at: sim.flown };
};
/** Ticks: a friend's touch, and how long Liisu is steered before she is steered anew. */
const TOUCHES = steps(15, 110, 12);
/** A throw played by one who does the clever thing: Liisu goes for the nearest crate ahead, Muki for one of them. */
const played = (track, before, { aim, at, to }, who) => {
  const sim = after(track, before);
  sim.launch(aim, who);
  const stands = () =>
    sim.crates.filter(({ goneIn }) => goneIn === null).map(({ body }) => body.position);
  while (sim.phase !== 'wait') {
    if (sim.waits === 'point') {
      const { x, y, z } = stands()[to] ?? { x: 12, y: 1, z: 0 };
      sim.point({ x, y, z });
    } else if (sim.waits === 'pull') sim.launch({ pull: 0.8, turn: 0 });
    else if (who !== 'liisu') {
      if (sim.flown >= at && sim.canTouch) sim.tap();
    } else if (
      sim.flown >= at &&
      sim.phase === 'fly' &&
      (sim.floating !== null || sim.canTouch) &&
      sim.flown % 6 === 0
    ) {
      const { x, z } = sim.body.position;
      const { x: vx, z: vz } = sim.body.velocity;
      const off = (one) => {
        const turn = Math.atan2(one.z - z, one.x - x) - Math.atan2(vz, vx);
        return Math.atan2(Math.sin(turn), Math.cos(turn));
      };
      const [near] = stands()
        .filter((one) => Math.abs(off(one)) < 1.2)
        .sort((a, b) => Math.hypot(a.x - x, a.z - z) - Math.hypot(b.x - x, b.z - z));
      sim.steer(near ? round(Math.max(-1, Math.min(1, off(near) * 2))) : 0);
    }
    sim.tick();
  }
  return sim.made().at(-1);
};
const friendTries = (track, before, every, who) =>
  FIRST.filter((_, i) => i % every === before.length % every).flatMap((aim) =>
    TOUCHES.flatMap((at) =>
      (who === 'muki' ? [0, 1, 2, 3] : [0]).map((to) =>
        played(track, before, { aim, at, to }, who),
      ),
    ),
  );
/** Every throw worth a try. An animal lets go from one place however he came, so few ways to it do. */
const tries = (track, before, every) => {
  const all = [];
  let held = 0;
  const who = track.brings ?? track.best ?? 'lalli';
  if (who !== 'lalli') return friendTries(track, before, every, who);
  FIRST.forEach((aim, i) => {
    if (i % every !== before.length % every) return;
    const waits = track.beasts.length > 0 && waitsAfter(track, before, aim);
    if (!waits) {
      all.push({ aim, taps: [] }, ...JUMPS.map((tap) => ({ aim, taps: [tap] })));
      return;
    }
    if (held++ % 6 !== 0 || held > 13) return;
    if (waits.by === 'pull')
      all.push(...AGAIN.map((one) => ({ aim, taps: [], again: [{ at: waits.at, aim: one }] })));
    else all.push(...SENDS.map((later) => ({ aim, taps: [waits.at + later] })));
  });
  return all;
};
/** The best few of them, or only the first that clears the track. */
const best = (track, before, many, every) => {
  const all = [];
  for (const one of tries(track, before, every)) {
    const throws = [...before, one];
    const way = { throws, left: after(track, throws).left() };
    if (way.left === 0) return [way];
    all.push(way);
  }
  return all.sort((a, b) => a.left - b.left).slice(0, many);
};

/** Throws that clear the track, as few as its golden crate asks if there are such. */
const solve = (track) => {
  let ways = best(track, [], 8, 1);
  const first = ways[0];
  for (let made = 1; ; made++) {
    const done = ways.filter(({ left }) => left === 0);
    if (done.length > 0) return { throws: done[0].throws, first };
    if (made >= track.throws) return { throws: null, first, left: ways[0].left };
    const next = [];
    for (const { throws } of ways) {
      next.push(...best(track, throws, 3, 2));
      if (next.at(-1)?.left === 0) break;
    }
    ways = next.sort((a, b) => a.left - b.left).slice(0, 5);
  }
};

const found = {};
let failed = 0;
for (const track of ALL) {
  if (only.length > 0 && !only.includes(track.id) && !only.includes(track.place)) continue;
  const begun = Date.now();
  const { throws, first, left } = solve(track);
  const crates = createSim(track).left();
  if (throws) found[track.id] = throws;
  if (!throws || throws.length > track.gold) failed++;
  console.log(
    track.id.padEnd(16),
    `${crates} crates`,
    throws
      ? `cleared by ${throws.length} of ${track.throws}, ${throws.length > track.gold ? 'NOT GOLDEN' : 'golden'}`
      : `NOT CLEARED, ${left} left`,
    `best first throw leaves ${first.left}`,
    `${Math.round((Date.now() - begun) / 1000)} s`,
  );
}
// Read only now, since another run may have written its tracks meanwhile.
const solutions = { ...JSON.parse(readFileSync(FILE, 'utf8')), ...found };
const inOrder = Object.fromEntries(
  ALL.flatMap(({ id }) => (solutions[id] ? [[id, solutions[id]]] : [])),
);
writeFileSync(FILE, `${JSON.stringify(inOrder)}\n`);
await server.close();
process.exitCode = failed > 0 ? 1 : 0;
