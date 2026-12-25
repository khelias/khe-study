/**
 * Finds throws that clear every track of Lallipall and writes them for the unit test, which only plays
 * them: `node scripts/lallipall-solutions.mjs [TRACK...]` after a change of a track or of the physics.
 * A place's name stands for its tracks; three places at once take about two minutes.
 * It also says how often a hand that is a little off still clears the track.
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

const round = (value) => Math.round(value * 100) / 100;
/** Pull, turn and the tick of a jump, or none. */
const GRID = [];
for (let pull = 0.2; pull <= 1.001; pull += 0.08)
  for (let turn = -0.44; turn <= 0.441; turn += 0.08)
    for (const jump of [null, 60, 95])
      GRID.push({
        aim: { pull: round(pull), turn: round(turn) },
        jumps: jump === null ? [] : [jump],
      });

const leftAfter = (track, throws) => {
  const sim = createSim(track);
  sim.replay(throws);
  return sim.left();
};
/** The best few throws after those made already; from the second on only some of the grid. */
const best = (track, before, many, every) =>
  GRID.filter((_, i) => i % every === before.length % every)
    .map((one) => ({ throws: [...before, one], left: leftAfter(track, [...before, one]) }))
    .sort((a, b) => a.left - b.left)
    .slice(0, many);

const solve = (track) => {
  let ways = best(track, [], 6, 1);
  const first = ways[0];
  for (let made = 1; ; made++) {
    const done = ways.filter(({ left }) => left === 0);
    if (done.length > 0) return { throws: done[0].throws, first };
    if (made >= track.throws) return { throws: null, first, left: ways[0].left };
    ways = ways.flatMap(({ throws }) => best(track, throws, 3, 3)).sort((a, b) => a.left - b.left);
    ways = ways.slice(0, 5);
  }
};
/** The share of hands, each off by a few hundredths, that still clear the track with the same throws. */
const steady = (track, throws) => {
  let clear = 0;
  for (let i = 0; i < 12; i++) {
    const off = (k) => (((i * 7 + k * 5) % 12) / 11 - 0.5) * 0.06;
    const shaky = throws.map(({ aim, jumps }, k) => ({
      aim: { pull: Math.min(1, aim.pull + off(k)), turn: aim.turn + off(k + 3) },
      jumps,
    }));
    if (leftAfter(track, shaky) === 0) clear++;
  }
  return clear / 12;
};

const found = {};
let failed = 0;
for (const track of TRACKS) {
  if (only.length > 0 && !only.includes(track.id) && !only.includes(track.place)) continue;
  const begun = Date.now();
  const { throws, first, left } = solve(track);
  const crates = leftAfter(track, []);
  if (throws) found[track.id] = throws;
  else failed++;
  console.log(
    track.id.padEnd(16),
    `${crates} crates`,
    throws
      ? `cleared by ${throws.length} of ${track.throws}, shaky hand ${Math.round(steady(track, throws) * 100)}%`
      : `NOT CLEARED, ${left} left`,
    `best first throw leaves ${first.left}`,
    `${Math.round((Date.now() - begun) / 1000)} s`,
  );
}
// Read only now, since another run may have written its tracks meanwhile.
const solutions = { ...JSON.parse(readFileSync(FILE, 'utf8')), ...found };
const inOrder = Object.fromEntries(
  TRACKS.flatMap(({ id }) => (solutions[id] ? [[id, solutions[id]]] : [])),
);
writeFileSync(FILE, `${JSON.stringify(inOrder)}\n`);
await server.close();
process.exitCode = failed > 0 ? 1 : 0;
