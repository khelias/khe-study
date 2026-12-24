/**
 * Roborada's rules: what the cards make the robot do on its board, and how few of them bring it to the
 * charger. Pure and without words.
 */
import type { Cell, RoboCard, RoboTask, RoboWay } from '../types/game';

/** To the right, down, left and up, as the ways are counted. */
export const WAYS: readonly Cell[] = [
  { x: 1, y: 0 },
  { x: 0, y: 1 },
  { x: -1, y: 0 },
  { x: 0, y: -1 },
];
/** The most steps one card counts. */
export const MOST_STEPS = 5;

export const sameCell = (a: Cell, b: Cell): boolean => a.x === b.x && a.y === b.y;
const among = (cells: readonly Cell[], cell: Cell): boolean =>
  cells.some((one) => sameCell(one, cell));
const turned = (way: RoboWay, by: 1 | -1): RoboWay => ((way + by + 4) % 4) as RoboWay;

/** Where the robot is, the way it looks, and what it has. */
export interface RoboState {
  cell: Cell;
  way: RoboWay;
  /** Which of the task's nuts it has picked up. */
  nuts: readonly number[];
  key: boolean;
}
export interface RoboMove {
  /** The card that asked for it. */
  card: number;
  to: RoboState;
  /** It went by itself, on ice. */
  slides?: boolean;
  /** It ran into a boulder, the shut gate or the edge, and stays where it was. */
  bumps?: boolean;
}
export interface RoboRun {
  moves: RoboMove[];
  end: RoboState;
  /** At the charger with every nut, stopped by something, at the charger without a nut, or out of cards. */
  how: 'home' | 'bump' | 'nuts' | 'short';
  /** The card it bumped at. */
  at: number | null;
}

export const startOf = ({ start, facing }: RoboTask): RoboState => ({
  cell: start,
  way: facing,
  nuts: [],
  key: false,
});

const isHome = ({ goal, nuts }: RoboTask, state: RoboState): boolean =>
  goal !== null && sameCell(goal, state.cell) && state.nuts.length === nuts.length;

/** The state one cell further, or null when something is in the way. */
function stepFrom(task: RoboTask, state: RoboState, way: RoboWay): RoboState | null {
  const cell = { x: state.cell.x + WAYS[way]!.x, y: state.cell.y + WAYS[way]!.y };
  const { width, height, stones, gate, key, nuts } = task;
  if (cell.x < 0 || cell.y < 0 || cell.x >= width || cell.y >= height) return null;
  if (among(stones, cell) || (gate && sameCell(gate, cell) && !state.key)) return null;
  const nut = nuts.findIndex((one) => sameCell(one, cell));
  return {
    cell,
    way,
    nuts: nut === -1 || state.nuts.includes(nut) ? state.nuts : [...state.nuts, nut],
    key: state.key || (key !== null && sameCell(key, cell)),
  };
}

/** What one card does from a state. */
function play(task: RoboTask, from: RoboState, card: RoboCard, index: number): RoboMove[] {
  if (card.kind === 'turn') {
    return [{ card: index, to: { ...from, way: turned(from.way, card.by) } }];
  }
  const way = card.kind === 'go' ? card.way : from.way;
  const moves: RoboMove[] = [];
  let state = from;
  for (let step = 0; step < card.steps; step++) {
    const next = stepFrom(task, state, way);
    if (!next) return [...moves, { card: index, to: { ...state, way }, bumps: true }];
    state = next;
    moves.push({ card: index, to: state });
    while (among(task.ice, state.cell) && !isHome(task, state)) {
      const on = stepFrom(task, state, way);
      if (!on) break;
      state = on;
      moves.push({ card: index, to: state, slides: true });
    }
    if (isHome(task, state)) break;
  }
  return moves;
}

/** Runs the cards, as many times over as the task says, until the robot is home or bumps. */
export function runCards(task: RoboTask, cards: readonly RoboCard[]): RoboRun {
  const moves: RoboMove[] = [];
  let end = startOf(task);
  for (let lap = 0; lap < task.laps; lap++) {
    for (const [i, card] of cards.entries()) {
      const played = play(task, end, card, i);
      moves.push(...played);
      const last = played[played.length - 1]!;
      end = last.to;
      if (last.bumps) return { moves, end, how: 'bump', at: i };
      if (isHome(task, end)) return { moves, end, how: 'home', at: null };
    }
  }
  const there = task.goal !== null && sameCell(task.goal, end.cell);
  return { moves, end, how: there ? 'nuts' : 'short', at: null };
}

/** The cards a child can lay in this task. */
export function cardsFor({ turns, numbers }: RoboTask): RoboCard[] {
  const steps = Array.from({ length: numbers ? MOST_STEPS : 1 }, (_, i) => i + 1);
  return turns
    ? [
        ...steps.map((one): RoboCard => ({ kind: 'ahead', steps: one })),
        { kind: 'turn', by: 1 },
        { kind: 'turn', by: -1 },
      ]
    : ([0, 1, 2, 3] as const).flatMap((way) =>
        steps.map((one): RoboCard => ({ kind: 'go', way, steps: one })),
      );
}

const nameOf = ({ cell, way, nuts, key }: RoboState, turns: boolean): string =>
  `${cell.x},${cell.y},${turns ? way : ''},${[...nuts].sort().join('')},${key}`;

/** The fewest cards that bring the robot home from a state, for a task that is run once; null when none do. */
export function solve(task: RoboTask, from: RoboState = startOf(task)): RoboCard[] | null {
  const options = cardsFor(task);
  const seen = new Set([nameOf(from, task.turns)]);
  let front: { state: RoboState; cards: RoboCard[] }[] = [{ state: from, cards: [] }];
  while (front.length > 0) {
    const next: typeof front = [];
    for (const { state, cards } of front) {
      for (const card of options) {
        const moves = play(task, state, card, 0);
        const last = moves[moves.length - 1]!;
        if (last.bumps) continue;
        const laid = [...cards, card];
        if (isHome(task, last.to)) return laid;
        const name = nameOf(last.to, task.turns);
        if (seen.has(name)) continue;
        seen.add(name);
        next.push({ state: last.to, cards: laid });
      }
    }
    front = next;
  }
  return null;
}

export const sameCard = (a: RoboCard | undefined, b: RoboCard | undefined): boolean =>
  JSON.stringify(a) === JSON.stringify(b);

/** The cards with the next one put right: what the child has laid stays as far as it can lead home. */
export function helpOn(task: RoboTask, cards: readonly RoboCard[]): RoboCard[] {
  if (task.kind === 'go' && task.laps === 1) {
    for (let kept = Math.min(cards.length, task.slots - 1); kept > 0; kept--) {
      const laid = cards.slice(0, kept);
      const run = runCards(task, laid);
      if (run.how === 'bump' || run.how === 'home') continue;
      const rest = solve(task, run.end);
      if (rest && kept + rest.length <= task.slots) return [...laid, rest[0]!];
    }
    return task.answer.slice(0, 1);
  }
  const wrong = task.answer.findIndex((card, i) => !sameCard(card, cards[i]));
  if (wrong === -1) return [...task.answer];
  return [
    ...task.answer.slice(0, wrong + 1),
    ...(task.kind === 'mend' ? cards.slice(wrong + 1) : []),
  ];
}
