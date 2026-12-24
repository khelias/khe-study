/** What Kujundaja asks at each level: which figure, how it is shown, and the blocks in the child's tray. */
import type {
  BlockRound,
  BlockWish,
  FigureItem,
  PaintedBlock,
} from '../curriculum/packs/geometry/figures';
import type { BlockTask, RngFunction } from '../types/game';
import {
  clash,
  coverOf,
  drawingOf,
  makes,
  mirrored,
  onItsSide,
  SHAPES,
  turnOn,
  type Grid,
  type Laid,
  type Turned,
} from './blocks';
import { shuffle } from './rng';

export const BLOCK_TASKS = 4;

/** The grid cells a figure takes. */
export function sizeOf(blocks: readonly Laid[]): Grid {
  return blocks.reduce(
    (size, block) => {
      const { width, height } = drawingOf(block);
      return {
        width: Math.max(size.width, block.x + width),
        height: Math.max(size.height, block.y + height),
      };
    },
    { width: 0, height: 0 },
  );
}

/** A figure of halves with both of them: the left one first. */
export function wholeOf({ halved, blocks }: FigureItem): PaintedBlock[] {
  if (!halved) return [...blocks];
  const { width } = sizeOf(blocks);
  return [
    ...blocks.map((block) => mirrored(block, width)),
    ...blocks.map((block) => ({ ...block, x: block.x + width })),
  ];
}

const LOOKS = {
  same: (blocks: readonly PaintedBlock[]) => [...blocks],
  mirror: (blocks: readonly PaintedBlock[]) =>
    blocks.map((block) => mirrored(block, sizeOf(blocks).width)),
  side: (blocks: readonly PaintedBlock[]) =>
    blocks.map((block) => onItsSide(block, sizeOf(blocks).height)),
};

/** Whether a figure looks different so: one that is alike on both sides is no mirror image to build. */
const changes = (figure: FigureItem, look: BlockTask['look']): boolean =>
  look === 'same' || !makes(LOOKS[look](wholeOf(figure)), wholeOf(figure));

function layTask(
  figure: FigureItem,
  wish: BlockWish,
  round: BlockRound,
  rng: RngFunction,
): BlockTask {
  const model = wholeOf(figure);
  const look = wish.look ?? 'same';
  const target = LOOKS[look](model);
  const half = figure.blocks.length;
  // The first block of a copy is there already, so that the child knows where to go on from.
  const order = shuffle([...target.keys()], rng);
  const given =
    wish.kind === 'mirror'
      ? target.slice(0, half)
      : wish.kind === 'copy'
        ? target.filter((_, i) => i === order[0])
        : [];
  const mine = target.filter((block) => !given.includes(block));
  const wanted = new Set(mine.map(({ shape }) => shape));
  const strangers = shuffle(
    SHAPES.filter((shape) => !wanted.has(shape) && shape !== 'gable' && shape !== 'beam'),
    rng,
  );
  const extras = Array.from({ length: round.extra }, (_, i) => ({
    shape: strangers[i]!,
    turn: 0 as const,
    paint: mine[i % mine.length]!.paint,
  }));
  const tray = shuffle([...mine, ...extras], rng).map(({ shape, turn, paint }) => {
    let now = turn;
    if (round.turned)
      for (let i = Math.floor(rng() * 4); i > 0; i--) now = turnOn({ shape, turn: now });
    return { shape, turn: now, paint };
  });
  return {
    kind: wish.kind,
    figure: figure.id,
    look,
    grid: sizeOf(target),
    target,
    given,
    tray,
    lines: round.lines,
    turned: round.turned,
    extra: round.extra,
  };
}

/** Four figures, no two alike, and those not met for longest first. */
export function dealBlocks(
  round: BlockRound,
  figures: readonly FigureItem[],
  met: readonly string[],
  rng: RngFunction,
): BlockTask[] {
  const [least, most] = round.blocks;
  // The newest is the first of those met.
  const since = (id: string) => (met.includes(id) ? met.indexOf(id) : met.length);
  const left = shuffle([...figures], rng).sort((a, b) => since(b.id) - since(a.id));
  const named = new Set<string>();
  return round.wishes.map((wish) => {
    const suits = (figure: FigureItem) =>
      (figure.halved ?? false) === (wish.kind === 'mirror') &&
      !named.has(figure.name.en) &&
      changes(figure, wish.look ?? 'same');
    const sized = ({ blocks }: FigureItem) => blocks.length >= least && blocks.length <= most;
    const figure =
      left.find((one) => suits(one) && (wish.kind === 'mirror' || sized(one))) ?? left.find(suits)!;
    named.add(figure.name.en);
    return layTask(figure, wish, round, rng);
  });
}

const lies = (a: Laid, b: Laid): boolean => {
  const [one, other] = [coverOf(a), coverOf(b)];
  return one.length === other.length && one.every((part) => other.includes(part));
};

/** A block in the tray, or where the child has laid it. */
export type Mine = Turned & { at: { x: number; y: number } | null };
export const laidOf = <Block extends Mine>(mine: readonly Block[]): (Block & Laid)[] =>
  mine.flatMap((block) => (block.at ? [{ ...block, ...block.at }] : []));

/** One more block in its place, and whatever lies in its way, or where nothing belongs, back in the tray. */
export function helpWith<Block extends Mine>(task: BlockTask, mine: readonly Block[]): Block[] {
  const { target } = task;
  const right = ({ at, ...block }: Mine): boolean =>
    at !== null && target.some((one) => lies({ ...block, ...at }, one));
  const wanted = target.filter(
    (one) => ![...task.given, ...laidOf(mine)].some((block) => lies(block, one)),
  );
  const next = wanted[0];
  const cleared = mine.map((block) => {
    const inTheWay = next && block.at && clash({ ...block, ...block.at }, next);
    return inTheWay || (wanted.length < 2 && !right(block)) ? { ...block, at: null } : block;
  });
  if (!next) return cleared;
  const alike = (block: Block) => block.shape === next.shape;
  const free = cleared.findIndex((block) => alike(block) && !block.at);
  const at = free !== -1 ? free : cleared.findIndex((block) => alike(block) && !right(block));
  return cleared.map((block, i) =>
    i === at ? { ...block, turn: next.turn, at: { x: next.x, y: next.y } } : block,
  );
}
