/** The board of slabs, what lies on it, and the robot that goes over it. */
import React, { useEffect, useState } from 'react';
import { FlatPiece } from '../../components/world/FlatPiece';
import { sameCell, WAYS } from '../../engine/roboRun';
import type { Cell, RoboTask } from '../../types/game';
import { middleOf, SLAB } from './layout';
import {
  pieceBox,
  pieceUrl,
  robotAt,
  ROBOT_GRID,
  type RoboFrame,
  type RoboPiece,
} from './pictures';
import { LASTS, type Robo } from './useRobo';

const keyOf = ({ x, y }: Cell): string => `${x} ${y}`;

const Piece: React.FC<{ name: RoboPiece; cell: Cell; className?: string }> = ({
  name,
  cell,
  className,
}) => (
  <FlatPiece
    url={pieceUrl(name)}
    box={pieceBox(name)}
    {...middleOf(cell)}
    className={className}
    // What is nearer stands before what is further.
    style={{ zIndex: 10 + cell.y * 10 }}
  />
);

export const Board: React.FC<{
  task: RoboTask;
  robo: Robo;
  /** Called with a tapped slab, where the child is to say where the robot stops. */
  onSay: ((cell: Cell) => void) | null;
  slabName: (cell: Cell) => string;
}> = ({ task, robo, onSay, slabName }) => {
  const { robot, phase, tapped } = robo;
  const cells = Array.from({ length: task.width * task.height }, (_, i) => ({
    x: i % task.width,
    y: Math.floor(i / task.width),
  }));
  const icy = (cell: Cell) => task.ice.some((one) => sameCell(one, cell));
  return (
    <>
      {cells.map((cell) => (
        <FlatPiece
          key={keyOf(cell)}
          url={pieceUrl(icy(cell) ? 'ice' : (cell.x + cell.y) % 2 ? 'slab-1' : 'slab-2')}
          box={pieceBox('slab-1')}
          {...middleOf(cell)}
        />
      ))}
      {task.stones.map((cell) => (
        <Piece
          key={keyOf(cell)}
          name={(cell.x * 3 + cell.y) % 2 ? 'boulder-1' : 'boulder-2'}
          cell={cell}
        />
      ))}
      {task.goal && <Piece name="charger" cell={task.goal} />}
      {task.nuts.map(
        (cell, i) => !robot.nuts.includes(i) && <Piece key={keyOf(cell)} name="nut" cell={cell} />,
      )}
      {task.key && !robot.key && <Piece name="key" cell={task.key} />}
      {task.gate && <Piece name={robot.key ? 'gate-open' : 'gate'} cell={task.gate} />}
      <Robot robo={robo} />
      {onSay &&
        cells
          .filter((cell) => !task.stones.some((one) => sameCell(one, cell)))
          .map((cell) => {
            const { x, y } = middleOf(cell);
            const wrong = phase === 'stop' && tapped !== null && sameCell(tapped, cell);
            return (
              <button
                key={keyOf(cell)}
                type="button"
                data-testid="robo-slab"
                data-cell={keyOf(cell)}
                aria-label={slabName(cell)}
                onClick={() => onSay(cell)}
                className={`robo-slab ${wrong ? 'robo-wrong' : ''}`}
                style={{
                  left: x - SLAB.width / 2 + 2,
                  top: y - SLAB.height / 2 + 2,
                  width: SLAB.width - 4,
                  height: SLAB.height - 4,
                }}
              />
            );
          })}
    </>
  );
};

const Robot: React.FC<{ robo: Robo }> = ({ robo }) => {
  const { robot, how, phase, why, moves, turn } = robo;
  const [blinks, setBlinks] = useState(false);
  const rests = phase === 'lay';
  useEffect(() => {
    if (!rests) return;
    const id = setInterval(() => {
      setBlinks(true);
      setTimeout(() => setBlinks(false), 160);
    }, 2600);
    return () => clearInterval(id);
  }, [rests]);
  const { x, y } = middleOf(robot.cell);
  const face = phase === 'joy' ? 'robot-happy' : why === 'bump' ? 'robot-dizzy' : null;
  const frame: RoboFrame =
    how === 'steps' ? (moves % 2 ? 'step-1' : 'step-2') : rests && blinks ? 'blink' : 'calm';
  const [left = 0, top = 0, width = 0, height = 0] = pieceBox('robot');
  const way = WAYS[robot.way]!;
  return (
    <div
      // On a new board the robot is there at once.
      key={turn}
      data-testid="robo-robot"
      data-cell={keyOf(robot.cell)}
      className="robo-robot"
      style={{
        transform: `translate(${x}px, ${y}px)`,
        transitionDuration: `${how === 'slides' ? LASTS.slides : LASTS.steps}s`,
        zIndex: 15 + robot.cell.y * 10,
      }}
    >
      <div
        key={how === 'bumps' ? 'bumps' : 'goes'}
        className={how === 'bumps' ? 'robo-bumps' : phase === 'joy' ? 'robo-joy' : ''}
        style={{ '--dx': `${way.x * 16}px`, '--dy': `${way.y * 12}px` } as React.CSSProperties}
      >
        {face ? (
          <FlatPiece url={pieceUrl(face)} box={pieceBox(face)} x={0} y={0} />
        ) : (
          <div
            className="pointer-events-none absolute"
            style={{
              left,
              top,
              width,
              height,
              backgroundImage: `url(${pieceUrl('robot')})`,
              backgroundSize: ROBOT_GRID,
              backgroundPosition: robotAt(robot.way, frame),
            }}
          />
        )}
      </div>
    </div>
  );
};
