/**
 * Kujundaja in the lit world (ADR 0008): the child lays painted blocks into a shadow, builds the other
 * half of a figure or one after a model, and what is finished comes alive.
 */
import React, { useRef, useState } from 'react';
import { markFirst, useFirstMove } from '../../components/markFirst';
import { PaidHintButtons } from '../../components/shared';
import { WorldFrame } from '../../components/world/WorldFrame';
import {
  FIGURES,
  type FigureItem,
  type PaintedBlock,
} from '../../curriculum/packs/geometry/figures';
import { drawingOf, sameLook } from '../../engine/blocks';
import { laidOf, sizeOf, wholeOf } from '../../engine/blockTasks';
import { useProfileText } from '../../hooks/useProfileText';
import { getLocale } from '../../i18n';
import { useTranslation } from '../../i18n/useTranslation';
import type { BlockTask, ShapeShiftProblem } from '../../types/game';
import { GAME_CONFIG } from '../data';
import { layMeadow } from '../mathSnake/layout';
import { MEADOW, SNAKE_PICTURES, TREES } from '../mathSnake/pictures';
import type { GameViewProps } from '../registry';
import { BlockPicture, BlockShade } from './BlockPicture';
import { FINGER, layBlocks, promptEnd, type BlocksLayout } from './layout';
import { Marks } from './Marks';
import { isMuddled, useBlocks, type Blocks, type MyBlock } from './useBlocks';

/** A finger that moves less than this has tapped. */
const DRAGS = 8;
/** A click this soon after a drag, or after a tap, is the end of it and nothing new. */
const ENDS_MS = { drag: 80, tap: 500 };

interface ShapeShiftViewProps extends Omit<GameViewProps, 'problem'> {
  problem: ShapeShiftProblem;
  stars?: number;
  spendStars?: (count: number) => boolean;
}

interface Drag {
  id: number;
  /** Of which figure: a block can go while it is held, when the hint finishes it. */
  turn: number;
  pointer: number;
  /** Where it was taken, and how far it has been moved since. */
  from: { x: number; y: number };
  dx: number;
  dy: number;
  moved: boolean;
}

export const ShapeShiftView: React.FC<ShapeShiftViewProps> = ({
  problem,
  onAnswer,
  soundEnabled,
  stars = 0,
  spendStars,
  paused = false,
}) => {
  const t = useTranslation();
  const { formatText } = useProfileText();
  const text = t.games.shape_shift;
  const ready = SNAKE_PICTURES.useReady();
  const toShow = useFirstMove();
  const hints = GAME_CONFIG.shape_shift?.paidHints ?? [];
  const { now, tap, drop, help } = useBlocks(problem, { ready, paused, soundEnabled, onAnswer });
  const [drag, setDrag] = useState<Drag | null>(null);
  const dragRef = useRef<Drag | null>(null);
  /** The block let go last, and how. */
  const lifted = useRef<{ id: number; how: 'drag' | 'tap'; at: number } | null>(null);
  const moveTo = (next: Drag | null) => {
    dragRef.current = next;
    setDrag(next);
  };

  const { phase, turn, mine } = now;
  const task = problem.tasks[turn]!;
  const figure = FIGURES.find(({ id }) => id === task.figure)!;
  const name = figure.name[getLocale() === 'en' ? 'en' : 'et'];
  const [line = '', more = ''] = saying(now, task, name, text).map((one) => formatText(one));
  const joy = phase === 'joy';
  const free = toShow && mine.every(({ at }) => !at) ? mine : [];
  const placeOf = (block: MyBlock) =>
    task.target.find((one) => sameLook(one, block) && !task.given.includes(one));
  // A block that lies right already goes to its place; without one, some block has to be turned.
  const first =
    free.find(placeOf) ??
    free.find((block) => task.target.some(({ shape }) => shape === block.shape));
  const firstPlace = first && placeOf(first);
  const firstSize = firstPlace && drawingOf(firstPlace);

  const buyHint = () => {
    const cost = hints[0]?.cost;
    if (cost) help(() => spendStars?.(cost) ?? false);
  };

  const isHeld = ({ id }: MyBlock) => drag?.id === id && drag.turn === turn && drag.moved;

  /** The middle of a block on the screen, and how large it is drawn. */
  const standOf = (block: MyBlock, layout: BlocksLayout) => {
    const { cell, grid, places, small } = layout;
    const { width, height } = drawingOf(block);
    const place = places[block.id]!;
    const rest = block.at
      ? {
          x: grid.left + (block.at.x + width / 2) * cell,
          y: grid.top + (block.at.y + height / 2) * cell,
          scale: 1,
        }
      : { ...place, scale: small };
    if (!isHeld(block)) return rest;
    return { x: rest.x + drag!.dx, y: rest.y + drag!.dy, scale: 1 };
  };

  const letGo = (block: MyBlock, layout: BlocksLayout) => {
    const held = dragRef.current;
    if (!held || held.id !== block.id) return;
    moveTo(null);
    if (!held.moved) return;
    const { cell, grid, board, places } = layout;
    const { width, height } = drawingOf(block);
    const rest = block.at
      ? {
          x: grid.left + (block.at.x + width / 2) * cell,
          y: grid.top + (block.at.y + height / 2) * cell,
        }
      : places[block.id]!;
    const [x, y] = [rest.x + held.dx, rest.y + held.dy];
    const over =
      x > board.left &&
      x < board.left + board.width &&
      y > board.top &&
      y < board.top + board.height;
    drop(block.id, (x - grid.left) / cell - width / 2, (y - grid.top) / cell - height / 2, over);
  };

  return (
    <div className="absolute inset-0 isolate">
      <WorldFrame
        taskKey={`${problem.uid} ${turn}`}
        ready={ready}
        status={[line, more].filter(Boolean).join(' ')}
        promptTo={promptEnd}
        prompt={
          <div className="text-balance leading-tight text-ink">
            <p className="font-bold">{line}</p>
            {more && <p className="text-[15px]">{more}</p>}
          </div>
        }
        hint={
          <PaidHintButtons
            hints={hints}
            stars={stars}
            isOff={() => joy}
            onHintClick={buyHint}
            placement="inline"
          />
        }
      >
        {(screen, safe) => {
          const layout = layBlocks(safe, task);
          const { cell, board, grid, model, tray } = layout;
          const { grass, trees } = layMeadow(screen, safe);
          const inCells = (x: number, y: number) => ({
            left: grid.left + x * cell,
            top: grid.top + y * cell,
          });
          return (
            <div className="absolute inset-0 isolate select-none overflow-clip">
              {[
                { url: MEADOW.url, at: grass },
                { url: TREES.url, at: trees },
              ].map(({ url, at }) => (
                <img
                  key={url}
                  src={url}
                  alt=""
                  draggable={false}
                  className="pointer-events-none absolute max-w-none"
                  style={{ ...at, height: 'auto' }}
                />
              ))}
              {model && (
                <div
                  data-testid="blocks-model"
                  className="absolute grid place-items-center"
                  style={{ ...model }}
                >
                  <Model figure={figure} room={model} />
                </div>
              )}
              <div
                key={turn}
                data-testid="blocks-board"
                className="blocks-board"
                style={{ ...board }}
              />
              {task.kind !== 'fill' && (
                <Dots task={task} cell={cell} left={grid.left} top={grid.top} />
              )}
              {task.kind === 'mirror' && !joy && (
                <div
                  aria-hidden
                  className="blocks-mirror"
                  style={{
                    ...inCells(task.grid.width / 2, 0),
                    top: board.top,
                    height: board.height,
                  }}
                />
              )}
              {task.kind === 'fill' &&
                !joy &&
                task.target.map((block, i) => (
                  <div key={i} aria-hidden className="absolute" style={inCells(block.x, block.y)}>
                    <BlockShade block={block} size={cell} lines={task.lines} />
                  </div>
                ))}
              <div
                key={`tray ${turn}`}
                className={`blocks-tray ${joy ? 'invisible' : ''}`}
                style={{ ...tray }}
              />
              {joy ? (
                <div
                  data-testid="blocks-alive"
                  className={`blocks-alive blocks-${figure.motion}`}
                  style={{
                    ...inCells(0, 0),
                    width: task.grid.width * cell,
                    height: task.grid.height * cell,
                  }}
                >
                  {[...task.given, ...laidOf(mine)].map((block, i) => (
                    <div
                      key={i}
                      className="absolute"
                      style={{ left: block.x * cell, top: block.y * cell }}
                    >
                      <BlockPicture block={block} paint={block.paint} size={cell} />
                    </div>
                  ))}
                  <Marks figure={figure} look={task.look} cell={cell} grid={task.grid} />
                </div>
              ) : (
                <>
                  {task.given.map((block, i) => (
                    <div key={i} className="absolute" style={inCells(block.x, block.y)}>
                      <BlockPicture block={block} paint={block.paint} size={cell} />
                    </div>
                  ))}
                  {firstPlace && (
                    <div
                      className="absolute"
                      style={{
                        ...inCells(firstPlace.x, firstPlace.y),
                        width: firstSize!.width * cell,
                        height: firstSize!.height * cell,
                      }}
                      {...markFirst(true, 'to')}
                    />
                  )}
                  {mine.map((block) => {
                    const { x, y, scale } = standOf(block, layout);
                    const { width, height } = drawingOf(block);
                    const held = isHeld(block);
                    const [wide, high] = [width * cell, height * cell];
                    // A small block is hit in a finger's width round it.
                    const [padX, padY] = [wide, high].map((long) =>
                      Math.max(0, (FINGER / scale - long) / 2),
                    ) as [number, number];
                    return (
                      <button
                        key={`${turn} ${block.id}`}
                        type="button"
                        data-testid="blocks-block"
                        data-shape={`${block.shape} ${block.turn}`}
                        data-at={block.at ? `${block.at.x} ${block.at.y}` : undefined}
                        aria-label={`${text.shapes[block.shape]}, ${block.at ? text.onBoard : text.inTray}`}
                        {...markFirst(block === first)}
                        className={`blocks-block ${held ? 'blocks-held' : ''}`}
                        style={{
                          width: wide + 2 * padX,
                          height: high + 2 * padY,
                          padding: `${padY}px ${padX}px`,
                          left: -wide / 2 - padX,
                          top: -high / 2 - padY,
                          transform: `translate(${x}px, ${y}px) scale(${scale})`,
                        }}
                        onPointerDown={(event) => {
                          if (event.button !== 0 || dragRef.current?.turn === turn) return;
                          event.currentTarget.setPointerCapture(event.pointerId);
                          const from = { x: event.clientX, y: event.clientY };
                          moveTo({
                            id: block.id,
                            turn,
                            pointer: event.pointerId,
                            from,
                            dx: 0,
                            dy: 0,
                            moved: false,
                          });
                        }}
                        onPointerMove={(event) => {
                          const before = dragRef.current;
                          if (!before || before.pointer !== event.pointerId) return;
                          const dx = event.clientX - before.from.x;
                          const dy = event.clientY - before.from.y;
                          const moved = before.moved || Math.hypot(dx, dy) > DRAGS;
                          if (moved && !paused) moveTo({ ...before, dx, dy, moved });
                        }}
                        onPointerUp={(event) => {
                          if (dragRef.current?.pointer !== event.pointerId) return;
                          const pressed = dragRef.current;
                          if (pressed.id !== block.id || pressed.turn !== turn) return moveTo(null);
                          const how = pressed.moved ? 'drag' : 'tap';
                          lifted.current = { id: block.id, how, at: event.timeStamp };
                          letGo(block, layout);
                          // Not left to the click, which a long press does not send.
                          if (how === 'tap') tap(block.id);
                        }}
                        onPointerCancel={(event) => {
                          if (dragRef.current?.pointer === event.pointerId) moveTo(null);
                        }}
                        onClick={(event) => {
                          // By keys, or by a finger that came down beside a block still on its way.
                          const last = lifted.current;
                          lifted.current = null;
                          const isEnd =
                            last !== null &&
                            event.timeStamp - last.at <= ENDS_MS[last.how] &&
                            (last.how === 'tap' || last.id === block.id);
                          if (!isEnd) tap(block.id);
                        }}
                      >
                        <BlockPicture block={block} paint={block.paint} size={cell} />
                      </button>
                    );
                  })}
                </>
              )}
            </div>
          );
        }}
      </WorldFrame>
    </div>
  );
};

/** The figure as it is, small, for one that is built after it. */
const Model: React.FC<{ figure: FigureItem; room: { width: number; height: number } }> = ({
  figure,
  room,
}) => {
  const blocks: PaintedBlock[] = wholeOf(figure);
  const { width, height } = sizeOf(blocks);
  const cell = Math.min((room.height - 20) / height, (room.width - 24) / width, 52);
  return (
    <div className="blocks-model" style={{ padding: 10 }}>
      <div className="relative" style={{ width: width * cell, height: height * cell }}>
        {blocks.map((block, i) => (
          <div key={i} className="absolute" style={{ left: block.x * cell, top: block.y * cell }}>
            <BlockPicture block={block} paint={block.paint} size={cell} />
          </div>
        ))}
      </div>
    </div>
  );
};

/** A dot at every corner of the grid's cells, where no shadow says how large they are. */
const Dots: React.FC<{ task: BlockTask; cell: number; left: number; top: number }> = ({
  task: { grid },
  cell,
  left,
  top,
}) => (
  <svg
    aria-hidden
    className="pointer-events-none absolute overflow-visible"
    style={{ left, top }}
    width={grid.width * cell}
    height={grid.height * cell}
  >
    {Array.from({ length: (grid.width + 1) * (grid.height + 1) }, (_, i) => (
      <circle
        key={i}
        cx={(i % (grid.width + 1)) * cell}
        cy={Math.floor(i / (grid.width + 1)) * cell}
        r={2.5}
        className="blocks-dot"
      />
    ))}
  </svg>
);

/** What to build or what happened, and under it what helps. */
function saying(
  { phase, misfit, mine }: Blocks,
  task: BlockTask,
  name: string,
  text: ReturnType<typeof useTranslation>['games']['shape_shift'],
): string[] {
  if (phase === 'joy') return [text.done.replace('{name}', name)];
  const { kind, look, turned, extra } = task;
  const first =
    kind === 'fill' ? text.fill : kind === 'mirror' ? text.otherHalf : text.copies[look];
  if (misfit) return [text.misfit, turned ? text.turns : ''];
  if (isMuddled(task, mine)) return [first, kind === 'copy' ? text.compare : text.somethingOff];
  if (extra > 0) return [first, extra === 1 ? text.extraOne : text.extraTwo];
  return [first, turned ? text.turns : text.drags];
}
