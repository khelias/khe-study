/**
 * Laevade uputamine in the lit world (ADR 0008): ships wait under the mist on a lake. A right answer
 * gives three cones; the catapult sends one to the square the child taps, and only a miss uses it up.
 */
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { markFirst, useFirstMove } from '../../components/markFirst';
import { AnswerBadge } from '../../components/shared/AnswerMark';
import { PaidHintButtons } from '../../components/shared';
import { useStarFlight } from '../../components/shared/StarFlight';
import { Thing } from '../../components/pictures/Thing';
import { isLow } from '../../components/world/fit';
import { WorldFrame } from '../../components/world/WorldFrame';
import {
  CONES_PER_ANSWER,
  besideFire,
  hiddenSquare,
  isRevealed,
  isShipSunk,
  loadCones,
  shipAt,
  shootAt,
  uncover,
  type Shot,
} from '../../engine/battlelearn';
import { playMoment, playSound } from '../../engine/audio';
import { useAnswerMarks } from '../../hooks/useAnswerMarks';
import { useEliminateWrongOption } from '../../hooks/useEliminateWrongOption';
import { useMediaQuery } from '../../hooks/useMediaQuery';
import { useProfileText } from '../../hooks/useProfileText';
import { useTranslation } from '../../i18n/useTranslation';
import { useGameStore } from '../../stores/gameStore';
import { usePlaySessionStore } from '../../stores/playSessionStore';
import type { GameViewProps } from '../registry';
import type { BattleLearnProblem, Ship } from '../../types/game';
import { GAME_CONFIG } from '../data';
import { CUP, layShips, ON_PIER, ROW, SQUARE, type ShipsLayout } from './layout';
import { Piece } from './Piece';
import { LAKE, SHIPS, type PieceName } from './pictures';

const COLUMNS = 'ABCDEFGH';
const cellName = (row: number, col: number) => `${COLUMNS[col] ?? ''}${row + 1}`;

const FLIGHT_MS = 420;
/** A question of so many letters is written large and in one line. */
const SHORT = 16;
/** The right answer is seen before the cones come. */
const RIGHT_MS = 500;
const WIN_CONFIRM_DELAY_MS = 1000;
const BLOCKS: readonly PieceName[] = ['block-1', 'block-2', 'block-3', 'block-4'];
const MISTS: readonly PieceName[] = ['mist-1', 'mist-2', 'mist-3'];

const sound = (shot: Shot, on: boolean) => {
  if (shot === 'miss') playSound('splash', on);
  else if (shot === 'hit') playMoment('right', on);
  else if (shot === 'sunk') {
    playMoment('right', on);
    playMoment('streak', on, 0.3);
  } else if (shot === 'heart') playSound('success', on);
};

/** A ship is seen once it is sunk: a hit shows a fire on its square, not which way the ship lies. */
const ShipOnLake: React.FC<{ ship: Ship }> = ({ ship }) => {
  const [first = [0, 0], last = [0, 0]] = [ship.positions[0], ship.positions[ship.length - 1]];
  const down = first[1] === last[1];
  const name = `ship-${ship.length}${down ? '-down' : ''}` as PieceName;
  const at = {
    x: ((first[1] + last[1] + 1) / 2) * SQUARE,
    y: ((first[0] + last[0] + 1) / 2) * ROW,
  };
  return <Piece name={name} {...at} className="ship-sunk" />;
};

/** As many ships as are to be counted, or found. */
const SmallShips: React.FC<{ count: number }> = ({ count }) => (
  <span className="flex max-w-[210px] flex-wrap justify-center">
    {Array.from({ length: count }, (_, i) => (
      <span key={i} className="relative block h-6 w-10">
        <Piece name="ship-2" x={19} y={15} size={0.3} />
      </span>
    ))}
  </span>
);

/** Everything on the water, a row at a time, so what is nearer covers what is behind it. */
const Lake = React.memo(function Lake({ board }: { board: BattleLearnProblem }) {
  const { gridSize } = board;
  const middle = { x: (gridSize * SQUARE) / 2, y: (gridSize * ROW) / 2 };
  const lastRow = (ship: Ship) => Math.max(...ship.positions.map(([row]) => row));
  return (
    <>
      <Piece name={`net-${gridSize}` as PieceName} {...middle} />
      {Array.from({ length: gridSize }, (_, row) => (
        <React.Fragment key={row}>
          {board.ships
            .filter((ship) => isShipSunk(ship) && lastRow(ship) === row)
            .map((ship) => (
              <ShipOnLake key={ship.id} ship={ship} />
            ))}
          {Array.from({ length: gridSize }, (_, col) => {
            const at = { x: (col + 0.5) * SQUARE, y: (row + 0.5) * ROW };
            const open = isRevealed(board, row, col);
            const cell = board.cellGrid[row]?.[col];
            const ship = shipAt(board, row, col);
            return (
              <React.Fragment key={col}>
                {open && !ship && cell === 'empty' && (
                  <>
                    <Piece name="ring" {...at} className="water-ring" />
                    <Piece name="floating" {...at} />
                  </>
                )}
                {open && (cell === 'star' || cell === 'heart') && (
                  <span
                    className="pointer-events-none absolute -translate-x-1/2 -translate-y-1/2"
                    style={{ left: at.x, top: at.y }}
                  >
                    <Thing name={cell === 'star' ? 'star-gold' : 'heart-full'} size={40} />
                  </span>
                )}
                {open && ship && !isShipSunk(ship) && (
                  <Piece name="flame" x={at.x} y={at.y + 16} size={1.9} className="world-lay" />
                )}
                <Piece
                  name={MISTS[(row * 3 + col * 2) % MISTS.length] ?? 'mist-1'}
                  {...at}
                  className={`mist ${open ? 'mist-gone' : ''}`}
                />
              </React.Fragment>
            );
          })}
        </React.Fragment>
      ))}
      {board.cones > 0 && (
        <div aria-hidden className="lake-fires pointer-events-none absolute inset-0">
          {besideFire(board).map(([row, col]) => (
            <span
              key={`${row} ${col}`}
              data-testid="beside-fire"
              className="lake-beside"
              style={{
                left: col * SQUARE + 5,
                top: row * ROW + 4,
                width: SQUARE - 10,
                height: ROW - 8,
              }}
            />
          ))}
        </div>
      )}
    </>
  );
});

const scaled = ({ left, top, scale }: { left: number; top: number; scale: number }) => ({
  transform: `translate(${left}px, ${top}px) scale(${scale})`,
});

interface Flight {
  row: number;
  col: number;
}

/** The cone on its way, from the catapult's cup to the square. */
const FlyingCone: React.FC<{ flight: Flight; layout: ShipsLayout }> = ({ flight, layout }) => {
  const { board, pier } = layout;
  const { catapult } = ON_PIER[pier.kind];
  const from = {
    x: pier.left + (catapult.x + CUP.x) * pier.scale,
    y: pier.top + (catapult.y + CUP.y) * pier.scale,
  };
  const to = {
    x: board.left + (flight.col + 0.5) * SQUARE * board.scale,
    y: board.top + (flight.row + 0.5) * ROW * board.scale,
  };
  return (
    <div
      data-testid="flying-cone"
      className="cone-across pointer-events-none absolute left-0 top-0"
      style={
        {
          '--from': `${from.x}px, ${from.y}px`,
          '--to': `${to.x}px, ${to.y}px`,
          animationDuration: `${FLIGHT_MS}ms`,
        } as React.CSSProperties
      }
    >
      <div className="cone-up" style={{ animationDuration: `${FLIGHT_MS}ms` }}>
        <Piece name="shot" x={0} y={0} size={pier.scale} />
      </div>
    </div>
  );
};

const answerSize = (text: string) =>
  text.length <= 2 ? 34 : text.length === 3 ? 28 : text.length <= 5 ? 21 : 15;

interface BattleLearnViewProps {
  problem: BattleLearnProblem;
  onAnswer: GameViewProps['onAnswer'];
  soundEnabled: boolean;
  gameType?: string;
  stars?: number;
  spendStars?: (count: number) => boolean;
}

export const BattleLearnView: React.FC<BattleLearnViewProps> = ({
  problem,
  onAnswer,
  soundEnabled,
  gameType,
  stars = 0,
  spendStars,
}) => {
  const t = useTranslation();
  const first = useFirstMove();
  const { formatText } = useProfileText();
  const text = t.battlelearn;
  const ready = SHIPS.useReady();
  const stillness = useMediaQuery('(prefers-reduced-motion: reduce)');
  const starFlight = useStarFlight();
  const paidHints = GAME_CONFIG[gameType ?? 'battlelearn']?.paidHints ?? [];

  const { question, cones, gridSize, gameWon } = problem;
  const [flight, setFlight] = useState<Flight | null>(null);
  const [found, setFound] = useState('');
  const marks = useAnswerMarks(question, question.correctIndex, soundEnabled, { showRight: false });
  const closed = marks.wrong;
  const right = marks.right !== null;

  /** The right answer's beat or a cone's flight, never both. */
  const beatRef = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(beatRef.current), []);

  // The handler lays the next question on the session's board, so a shot starts from that one.
  const setProblem = usePlaySessionStore((state) => state.setProblem);
  const boardNow = useCallback((): BattleLearnProblem => {
    const held = usePlaySessionStore.getState().problem;
    return held?.type === 'battlelearn' && held.uid === problem.uid ? held : problem;
  }, [problem]);

  // The first shot of a new player hits.
  const firstShot = problem.ships[0]?.positions[0];
  const answering = cones === 0 && !gameWon && !flight;
  const restartTimer = usePlaySessionStore((state) => state.restartProblemTimer);
  useEffect(() => {
    if (answering) restartTimer();
  }, [answering, question, restartTimer]);

  // The handler is new on every render of the game screen; the beat must not start over.
  const onAnswerRef = useRef(onAnswer);
  useEffect(() => {
    onAnswerRef.current = onAnswer;
  }, [onAnswer]);
  useEffect(() => {
    if (!gameWon) return;
    const timer = setTimeout(
      () => onAnswerRef.current(true, { confirmsGameWin: true }),
      WIN_CONFIRM_DELAY_MS,
    );
    return () => clearTimeout(timer);
  }, [gameWon]);

  const openWrong = question.options.flatMap((_, i) =>
    i === question.correctIndex || closed.includes(i) ? [] : [i],
  );
  const { eliminated, eliminate } = useEliminateWrongOption(openWrong, [question], spendStars);
  const isShut = (i: number) => closed.includes(i) || eliminated.includes(i);

  const answer = (i: number) => {
    if (!answering || right || isShut(i)) return;
    if (i !== question.correctIndex) {
      marks.markWrong(i);
      setFound(text.wrong);
      onAnswer(false);
      return;
    }
    const revealed = marks.markRight(i);
    setFound('');
    beatRef.current = setTimeout(() => {
      onAnswerRef.current(true, { revealed });
      setProblem(loadCones(boardNow()));
    }, RIGHT_MS);
  };

  const show = (result: ReturnType<typeof uncover>, row: number, col: number) => {
    if (!result) return;
    setProblem(result.board);
    sound(result.shot, soundEnabled);
    setFound(
      result.board.gameWon
        ? text.won
        : text.shots[result.shot].replace('{cell}', cellName(row, col)),
    );
  };

  const land = (row: number, col: number, from: Element) => {
    setFlight(null);
    const result = shootAt(boardNow(), row, col);
    show(result, row, col);
    if (result?.shot === 'heart') usePlaySessionStore.getState().gainRoundLife();
    // The board stays live until the end screen; a finished round pays nothing.
    if (result?.shot === 'star' && usePlaySessionStore.getState().round?.status === 'playing') {
      const { newAchievements } = useGameStore.getState().earnStars(1);
      usePlaySessionStore.getState().noteRoundAchievements(newAchievements);
      starFlight.fly(from, soundEnabled);
    }
  };

  const shoot = (row: number, col: number, from: Element) => {
    if (cones === 0 || gameWon || flight || isRevealed(problem, row, col)) return;
    // A board shot at goes on when the child comes back, also before its first question.
    usePlaySessionStore.getState().keep('round', problem.uid, true);
    playSound('take', soundEnabled);
    setFlight({ row, col });
    beatRef.current = setTimeout(() => land(row, col, from), stillness ? 0 : FLIGHT_MS);
  };

  const buyHint = (id: string) => {
    if (id === 'eliminate') {
      if (eliminate()) playSound('click', soundEnabled);
      return;
    }
    const board = boardNow();
    const [row, col] = hiddenSquare(board, id === 'reveal' ? 'ship' : 'empty') ?? [];
    const cost = paidHints.find((hint) => hint.id === id)?.cost;
    if (row === undefined || col === undefined || !cost || !spendStars?.(cost)) return;
    show(uncover(board, row, col), row, col);
  };

  const hints = gameWon
    ? []
    : paidHints.filter((hint) => (hint.id === 'eliminate') === (cones === 0));

  const renderBoard = (layout: ShipsLayout) => (
    <div
      data-testid="battlelearn-grid"
      role="group"
      aria-label={text.board.replace(
        '{count}',
        String(problem.ships.filter((ship) => !isShipSunk(ship)).length),
      )}
      className="absolute left-0 top-0 origin-top-left"
      style={{ width: gridSize * SQUARE, height: gridSize * ROW, ...scaled(layout.board) }}
    >
      <Lake board={problem} />
      {Array.from({ length: gridSize }, (_, i) => (
        <React.Fragment key={i}>
          <span
            aria-hidden
            className="lake-label absolute -translate-x-1/2"
            style={{ left: (i + 0.5) * SQUARE, top: -26 }}
          >
            {COLUMNS[i]}
          </span>
          <span
            aria-hidden
            className="lake-label absolute -translate-y-1/2"
            style={{ left: -22, top: (i + 0.5) * ROW }}
          >
            {i + 1}
          </span>
        </React.Fragment>
      ))}
      {problem.cellGrid.map((cells, row) =>
        cells.map((cell, col) => {
          if (isRevealed(problem, row, col)) return null;
          return (
            <button
              key={`${row}-${col}`}
              type="button"
              data-testid={`battlelearn-cell-${row}-${col}`}
              {...markFirst(first && cones > 0 && row === firstShot?.[0] && col === firstShot[1])}
              data-qa-cell-type={import.meta.env.DEV ? cell : undefined}
              disabled={cones === 0 || gameWon}
              aria-label={text.cell.replace('{cell}', cellName(row, col))}
              onClick={(event) => shoot(row, col, event.currentTarget)}
              className="absolute min-h-0 min-w-0 rounded-lg"
              style={{ left: col * SQUARE, top: row * ROW, width: SQUARE, height: ROW }}
            />
          );
        }),
      )}
    </div>
  );

  const renderPier = ({ pier }: ShipsLayout) => {
    const spots = ON_PIER[pier.kind];
    return (
      <div className="absolute left-0 top-0 origin-top-left" style={scaled(pier)}>
        <Piece name={`pier-${pier.kind}`} x={0} y={0} />
        <Piece
          key={found}
          name={closed.length > 0 && answering ? 'squirrel-oops' : 'squirrel-happy'}
          {...spots.squirrel}
          act={right || gameWon ? 'sing' : undefined}
          className={right || gameWon ? 'world-hop' : ''}
        />
        <Piece name={flight ? 'catapult-fired' : 'catapult'} {...spots.catapult} />
        {!flight && cones > 0 && (
          <Piece name="shot" x={spots.catapult.x + CUP.x} y={spots.catapult.y + CUP.y} />
        )}
        {answering
          ? question.options.map((option, i) => {
              const at = spots.answers[i];
              if (!at) return null;
              const side = 74 * spots.answerSize;
              return (
                <button
                  key={i}
                  type="button"
                  data-testid={`battlelearn-answer-${i}`}
                  data-qa-correct={import.meta.env.DEV ? i === question.correctIndex : undefined}
                  disabled={right || isShut(i)}
                  onClick={() => answer(i)}
                  className={`absolute block transition-[transform,opacity] duration-100 active:scale-95 ${isShut(i) ? 'opacity-40' : ''}`}
                  style={{
                    left: at.x - side / 2,
                    top: at.y - side / 2 - 10,
                    width: side,
                    height: side,
                  }}
                >
                  <Piece
                    name={BLOCKS[i] ?? 'block-1'}
                    x={side / 2}
                    y={side / 2 + 10}
                    size={spots.answerSize}
                  />
                  <span
                    className="font-display absolute inset-x-0 text-center leading-none text-white"
                    style={{
                      top: side * 0.42,
                      fontSize: answerSize(option) * spots.answerSize,
                      transform: 'translateY(-50%)',
                    }}
                  >
                    {option}
                  </span>
                  <AnswerBadge mark={marks.markOf(i)} className="-right-1 -top-1" />
                </button>
              );
            })
          : spots.cones.map((at, i) => (
              <React.Fragment key={i}>
                <Piece name="tray" {...at} />
                {/* One is in the catapult or on its way. */}
                {i < cones - 1 && <Piece name="cone" {...at} className="world-lay" />}
              </React.Fragment>
            ))}
      </div>
    );
  };

  const length = question.prompt.length;
  const burns = problem.ships.some((ship) => ship.hits > 0 && !isShipSunk(ship));
  const promptSize = !answering
    ? burns
      ? ''
      : 'whitespace-nowrap'
    : length > 45
      ? `world-prompt-long max-[767px]:text-[14.5px] ${length > 60 ? 'max-[359px]:text-[12.5px]' : 'max-[359px]:text-[14px]'}`
      : length > SHORT
        ? 'max-[767px]:text-[17px]'
        : 'world-prompt-big';
  return (
    <div className="absolute inset-0">
      <WorldFrame
        taskKey={problem.uid}
        ready={ready}
        promptFrom={(safe) => (isLow(safe) ? safe.width * 0.6 : undefined)}
        status={`${found} ${cones > 0 && !flight ? text.conesLeft.replace('{count}', String(cones)) : ''}`}
        prompt={
          <>
            {answering && question.shipsToCount !== undefined && (
              <span
                role="img"
                aria-label={text.shipsToCount.replace('{count}', String(question.shipsToCount))}
              >
                <SmallShips count={question.shipsToCount} />
              </span>
            )}
            {/* What the mist hides still. */}
            {!answering && !gameWon && (
              <span aria-hidden>
                <SmallShips count={problem.ships.filter((ship) => !isShipSunk(ship)).length} />
              </span>
            )}
            <p
              data-testid="battlelearn-prompt"
              className={`text-balance font-bold leading-tight text-ink ${promptSize}`}
            >
              {formatText(
                gameWon ? text.won : answering ? question.prompt : burns ? text.beside : text.aim,
              )}
            </p>
            {/* What a right answer brings, where the question and the screen leave room for it: the cones that were just used up. */}
            {answering && length <= SHORT && (
              <span
                aria-hidden
                data-testid="answer-brings"
                className="mt-1 flex justify-center [@media(max-height:740px)]:hidden"
              >
                {Array.from({ length: CONES_PER_ANSWER }, (_, i) => (
                  <span key={i} className="relative block h-8 w-9">
                    <Piece name="cone" x={18} y={18} size={0.62} />
                  </span>
                ))}
              </span>
            )}
          </>
        }
        hint={
          hints.length > 0 && (
            <PaidHintButtons
              hints={hints}
              stars={stars}
              disabled={
                flight !== null || right || (answering && openWrong.length <= eliminated.length)
              }
              onHintClick={buyHint}
              placement="inline"
            />
          )
        }
      >
        {(screen, safe) => {
          const layout = layShips(screen, safe, gridSize);
          return (
            <>
              <img
                src={LAKE.url}
                alt=""
                draggable={false}
                className="absolute left-0 top-0 max-w-none origin-top-left"
                style={{ width: LAKE.width, height: LAKE.height, ...scaled(layout.lake) }}
              />
              {renderBoard(layout)}
              {renderPier(layout)}
              {flight && !stillness && <FlyingCone flight={flight} layout={layout} />}
            </>
          );
        }}
      </WorldFrame>
      {starFlight.stars}
    </div>
  );
};
