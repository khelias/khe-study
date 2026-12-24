/**
 * What Roborada asks at each level: a board, what lies on it, and the cards that solve it. Every task
 * is made by trying boards until one asks for what it should.
 */
import type { Cell, RngFunction, RoboCard, RoboTask } from '../types/game';
import type { RoboBoard, RoboRoundItem, RoboWish } from '../curriculum/packs/math/grid_navigation';
import { randomInt, shuffle } from './rng';
import { cardsFor, runCards, sameCard, sameCell, solve } from './roboRun';

export const ROBO_TASKS = 5;
/** More cards than this in a row are work, not thought. */
const MOST_CARDS = 9;

const cellsOf = (width: number, height: number): Cell[] =>
  Array.from({ length: width * height }, (_, i) => ({ x: i % width, y: Math.floor(i / width) }));

/** Boulders beside a way that is laid already. */
const stonesOff = (way: readonly Cell[], { width, height, stones }: RoboBoard, rng: RngFunction) =>
  shuffle(
    cellsOf(width, height).filter((cell) => !way.some((one) => sameCell(one, cell))),
    rng,
  ).slice(0, stones);

const TRIES = 400;

/** An empty board with its stones and whatever else the task is to have, laid at random. */
function layBoard(round: RoboRoundItem, wish: RoboWish, rng: RngFunction): RoboTask {
  const { board, numbers } = round;
  const free = shuffle(cellsOf(board.width, board.height), rng);
  const take = (count: number): Cell[] => free.splice(0, count);
  const [start, goal] = take(2) as [Cell, Cell];
  const [key = null, gate = null] = wish.key ? take(2) : [];
  const nuts = take(wish.nuts ?? 0);
  const stones = take(board.stones + (wish.key ? 2 : 0) - (wish.ice ? 2 : 0));
  return {
    kind: wish.kind,
    width: board.width,
    height: board.height,
    start,
    facing: 1,
    goal: wish.kind === 'where' ? null : goal,
    stones,
    ice: wish.ice ? take(Math.round((board.width * board.height) / 5)) : [],
    nuts,
    key,
    gate,
    turns: wish.turns ?? false,
    numbers,
    laps: 1,
    cards: [],
    slots: 0,
    answer: [],
    faults: 0,
  };
}

/** The answer makes use of everything that was put on the board for it. */
function usesAll(task: RoboTask, answer: readonly RoboCard[], wish: RoboWish): boolean {
  const { moves } = runCards(task, answer);
  if (wish.ice && !moves.some(({ slides }) => slides)) return false;
  return !wish.key || (task.gate !== null && moves.some(({ to }) => sameCell(to.cell, task.gate!)));
}

function goTask(round: RoboRoundItem, wish: RoboWish, rng: RngFunction): RoboTask {
  // Turning takes cards of its own, and so does a way with something to fetch.
  const [usual, long] = round.board.cards;
  const least = usual + (wish.turns ? 1 : 0);
  const most = Math.min(MOST_CARDS, long + (wish.turns ? 2 : 0) + (wish.key || wish.nuts ? 1 : 0));
  let spare: RoboTask | null = null;
  for (let i = 0; i < TRIES * 4; i++) {
    const task = layBoard(round, wish, rng);
    const answer = solve(task);
    if (!answer) continue;
    const laid = {
      ...task,
      answer,
      slots: answer.length + round.spare,
    };
    spare ??= laid;
    if (answer.length < least || answer.length > most || !usesAll(task, answer, wish)) continue;
    return laid;
  }
  // Never yet needed: any board that can be solved.
  return spare ?? goTask(round, { kind: 'go' }, rng);
}

/** The same with its cards laid and one of them, or two, made wrong. */
function mendTask(round: RoboRoundItem, wish: RoboWish, rng: RngFunction): RoboTask {
  const faults = wish.faults ?? 1;
  const [least, most] = round.board.cards;
  const longer = {
    ...round,
    board: { ...round.board, cards: [Math.max(3, least), most + 1] as const },
  };
  for (let i = 0; i < TRIES; i++) {
    const task = goTask(longer, wish, rng);
    const options = cardsFor(task);
    const cards = [...task.answer];
    for (const at of shuffle([...cards.keys()], rng).slice(0, faults)) {
      cards[at] = shuffle(
        options.filter((card) => !sameCard(card, cards[at])),
        rng,
      )[0]!;
    }
    // Nor may it lead home with only one of two put right.
    const works = (row: RoboCard[]) => runCards(task, row).how === 'home';
    if (works(cards)) continue;
    const mended = cards.map((_, at) => cards.map((one, i) => (i === at ? task.answer[i]! : one)));
    if (faults > 1 && mended.some(works)) continue;
    return { ...task, kind: 'mend', cards, slots: cards.length, faults };
  }
  return goTask(round, wish, rng);
}

/** Cards that run through without a bump, for the child to follow in its head. */
function whereTask(round: RoboRoundItem, wish: RoboWish, rng: RngFunction): RoboTask {
  const { board } = round;
  const count = Math.min(6, Math.max(3, round.board.cards[0] + 1) + (wish.turns ? 1 : 0));
  for (let i = 0; i < TRIES * 4; i++) {
    const task = layBoard({ ...round, board: { ...board, stones: 0 } }, wish, rng);
    const options = cardsFor(task).filter((card) => card.kind === 'turn' || card.steps <= 3);
    const cards: RoboCard[] = [];
    for (let at = 0; at < count; at++) {
      // Straight back, or two turns in a row, is no way anybody would plan, nor is a turn at the end.
      const fits = options.filter((card) =>
        task.turns
          ? (card.kind === 'turn') === ((count - at) % 2 === 0)
          : !sameWay(card, cards[at - 1]),
      );
      cards.push(fits[Math.floor(rng() * fits.length)]!);
    }
    const run = runCards(task, cards);
    if (run.how === 'bump' || sameCell(run.end.cell, task.start)) continue;
    if (wish.ice && !run.moves.some(({ slides }) => slides)) continue;
    const way = run.moves.map(({ to }) => to.cell);
    const stones = stonesOff([task.start, ...way], board, rng);
    return { ...task, stones, cards, answer: cards, slots: cards.length };
  }
  return goTask(round, { kind: 'go' }, rng);
}

/** A few cards run several times over, which make a stair or a zigzag to the charger. */
function lapsTask(round: RoboRoundItem, wish: RoboWish, rng: RngFunction): RoboTask {
  const { board } = round;
  for (let i = 0; i < TRIES * 4; i++) {
    const task = layBoard({ ...round, board: { ...board, stones: 0 } }, { kind: 'go' }, rng);
    const laps = randomInt(2, 4, rng);
    const options = cardsFor(task).filter((card) => card.kind !== 'turn' && card.steps <= 2);
    const answer = Array.from(
      { length: randomInt(2, 3, rng) },
      () => options[Math.floor(rng() * options.length)]!,
    );
    if (answer.some((card, at) => sameWay(card, answer[at - 1]))) continue;
    const run = runCards({ ...task, goal: null, laps }, answer);
    const way = run.moves.map(({ to }) => to.cell);
    if (run.how === 'bump' || way.length < 5) continue;
    if (
      way.some(
        (cell, at) =>
          sameCell(cell, task.start) || way.slice(at + 1).some((one) => sameCell(one, cell)),
      )
    )
      continue;
    const laid: RoboTask = {
      ...task,
      goal: run.end.cell,
      laps,
      stones: stonesOff([task.start, ...way], board, rng),
      answer,
      slots: answer.length,
    };
    if (runCards(laid, answer).how === 'home') return laid;
  }
  return goTask(round, wish, rng);
}
const sameWay = (a: RoboCard, b: RoboCard | undefined): boolean =>
  a.kind === 'go' && b?.kind === 'go' && a.way % 2 === b.way % 2;

const MAKE = { go: goTask, mend: mendTask, where: whereTask };

export const dealRoboTasks = (round: RoboRoundItem, rng: RngFunction): RoboTask[] =>
  round.wishes.map((wish) => (wish.laps ? lapsTask : MAKE[wish.kind])(round, wish, rng));
