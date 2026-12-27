/**
 * Pairs under heaps of leaves in the lit world (ADR 0008), found in turns with a magpie: a picture
 * and its word, or a sum and its answer. Whoever finds a pair goes on.
 */
import React, { useRef } from 'react';
import { Animal } from '../../components/animals/Animal';
import { Magpie } from '../../components/animals/Magpie';
import { useFirstMove } from '../../components/markFirst';
import { Clearing } from '../../components/oak/Clearing';
import { PaidHintButtons } from '../../components/shared';
import { HandOver } from '../../components/world/HandOver';
import { WorldFrame } from '../../components/world/WorldFrame';
import {
  countOf,
  faceAt,
  isGone,
  isWon,
  partnerOf,
  type HiddenBoard,
  type HiddenFace,
  type Player,
} from '../../engine/magpieMemory';
import { useMediaQuery } from '../../hooks/useMediaQuery';
import { useProfileText } from '../../hooks/useProfileText';
import { useTranslation } from '../../i18n/useTranslation';
import type { MemoryMathProblem, PicturePairsProblem } from '../../types/game';
import { GAME_CONFIG } from '../data';
import type { GameViewProps } from '../registry';
import { Face, Heap } from './Heap';
import { layDuel, magpieAt, tradeAt, type DuelLayout } from './layout';
import { CLEARING_PICTURES } from './pictures';
import { FLIES, MOVES, pairShown, SWAPS, useDuel, type Play } from './useDuel';

const PLAYERS: readonly Player[] = ['child', 'magpie'];

/** Moves the magpie, and the two heaps it swaps, to where they are by now. */
function paintDuel(
  root: HTMLElement,
  layout: DuelLayout,
  { phase, picks, from, to }: Play,
  since: number,
  still: boolean,
): void {
  const trades = phase === 'swaps' ? (since - SWAPS.over) / (SWAPS.all - SWAPS.over) : 0;
  const looks = phase === 'flies' && from === 'home' ? FLIES.looks : 0;
  const share = (since - looks) / FLIES.over;
  const bird =
    trades > 0
      ? magpieAt(layout, picks![0], picks![1], still ? 0 : trades)
      : magpieAt(layout, from, to, !MOVES.has(phase) ? 1 : still ? Math.ceil(share) : share);
  const magpie = root.querySelector<HTMLElement>('[data-bird]');
  if (magpie) {
    magpie.style.transform = `translate(${bird.x}px, ${bird.y}px) scale(${bird.left ? -bird.size : bird.size}, ${bird.size})`;
  }
  root.querySelectorAll<HTMLElement>('[data-heap]').forEach((heap) => {
    const side = trades > 0 ? picks!.indexOf(Number(heap.dataset.heap)) : -1;
    if (side < 0) {
      if (heap.style.transform) heap.style.transform = '';
      return;
    }
    const { x, y } = tradeAt(layout, picks![side]!, picks![1 - side]!, trades);
    heap.style.transform = `translate(${x}px, ${y}px)`;
  });
}

interface MagpieMemoryViewProps extends Omit<GameViewProps, 'problem'> {
  problem: MemoryMathProblem | PicturePairsProblem;
  stars?: number;
  spendStars?: (count: number) => boolean;
}

export const MagpieMemoryView: React.FC<MagpieMemoryViewProps> = ({
  problem,
  onAnswer,
  soundEnabled,
  stars = 0,
  spendStars,
  paused = false,
}) => {
  const t = useTranslation();
  const { formatText } = useProfileText();
  const text = t.gameScreen.magpieMemory;
  const ready = CLEARING_PICTURES.useReady();
  const hints = GAME_CONFIG[problem.type]?.paidHints ?? [];
  const toShow = useFirstMove();
  const still = useMediaQuery('(prefers-reduced-motion: reduce)');

  const layoutRef = useRef<DuelLayout | null>(null);
  const rootRef = useRef<HTMLDivElement>(null);
  const paint = (now: Play, since: number) => {
    if (rootRef.current && layoutRef.current)
      paintDuel(rootRef.current, layoutRef.current, now, since, still);
  };
  const { play, sinceRef, turn, showPair } = useDuel(
    problem,
    { ready, paused, soundEnabled, onAnswer },
    paint,
  );
  const board = problem.boards[play.board]!;
  // A pair the hint shows is up too, until its time is over.
  const up = play.phase === 'shown' ? [...new Set([...play.open, ...play.picks!])] : play.open;
  const names = up.map((heap) => faceAt(board, play, heap).name);
  const [first = '', more = ''] = saying(play, board, text).map((line) => formatText(line));
  const over = play.phase === 'over' || play.phase === 'lost';
  const won = over && isWon(play);
  // The hand turns over the pair the magpie has shown.
  const next =
    play.open.length === 0 ? pairShown(problem)[0] : partnerOf(board, play, play.open[0]!);

  const buyHint = () => {
    const cost = hints[0]?.cost;
    if (cost) showPair(() => spendStars?.(cost) ?? false);
  };

  return (
    <div className="absolute inset-0 isolate">
      <WorldFrame
        taskKey={`${problem.uid} ${play.board}`}
        ready={ready}
        status={[first, more, names.join(', ')].filter(Boolean).join(' ')}
        prompt={
          <>
            <p className="text-balance">{first}</p>
            {more && <p className="world-prompt-sub text-balance">{more}</p>}
          </>
        }
        hint={
          <PaidHintButtons
            hints={hints}
            stars={stars}
            isOff={() => play.phase !== 'mine'}
            onHintClick={buyHint}
            placement="inline"
          />
        }
      >
        {(screen, safe) => {
          const layout = layDuel(screen, safe, board.length);
          const { cell, size, heaps, players, small, piles } = layout;
          const goal = piles[play.turn][countOf(play, play.turn)];
          return (
            <HandOver
              layout={layout}
              layoutRef={layoutRef}
              paint={() => paint(play, sinceRef.current)}
            >
              <div ref={rootRef} className="absolute inset-0 isolate">
                <Clearing {...layout.clearing} />
                {heaps.map((at, i) => {
                  const open = up.includes(i);
                  const face = faceAt(board, play, i);
                  return (
                    <Heap
                      key={`${play.board} ${i}`}
                      at={at}
                      index={i}
                      face={face}
                      label={open ? face.name : text.heap.replace('{n}', String(i + 1))}
                      cell={cell}
                      size={size}
                      open={open}
                      gone={isGone(board, play, i)}
                      goes={
                        play.phase === 'taken' && open && goal
                          ? { ...goal, size: small / size }
                          : null
                      }
                      first={toShow && play.phase === 'mine' && i === next}
                      goesOn={play.open.length === 0}
                      onTurn={() => turn(i)}
                    />
                  );
                })}
                {PLAYERS.map((who) => (
                  <div key={who} aria-hidden data-testid={`pile-${who}`}>
                    {play.found
                      .filter(({ by }) => by === who)
                      .map(({ pair }, i) => (
                        <span key={pair}>
                          <Face face={trophyOf(board, pair)} {...piles[who][i]!} size={small} />
                        </span>
                      ))}
                  </div>
                ))}
                <span aria-hidden>
                  <Animal
                    // It may be singing for its turn already, and sings anew when it wins.
                    key={String(won)}
                    name="squirrel-right"
                    {...players.child}
                    act={won || (play.turn === 'child' && !over) ? 'sing' : 'idle'}
                    className={won ? 'world-cheers' : ''}
                  />
                </span>
                {PLAYERS.map((who) => {
                  const mine = countOf(play, who);
                  const leads = mine > countOf(play, who === 'child' ? 'magpie' : 'child');
                  const { x, y } = players[who];
                  return (
                    <span
                      key={who}
                      aria-hidden
                      data-testid={`pairs-${who}`}
                      className={`pointer-events-none absolute z-[950] min-w-9 -translate-x-1/2 -translate-y-full rounded-full px-2.5 text-center text-2xl font-bold leading-8 tabular-nums text-ink ${leads ? 'bg-sun' : 'bg-surface'}`}
                      style={{ left: x, top: y - layout.figure + 2 }}
                    >
                      {mine}
                    </span>
                  );
                })}
                <div data-bird aria-hidden className="absolute left-0 top-0 z-[900]">
                  <Magpie size={1} />
                </div>
              </div>
            </HandOver>
          );
        }}
      </WorldFrame>
    </div>
  );
};

/** What a found pair is kept as: its picture, or the answer without the sums. */
const trophyOf = (board: HiddenBoard, pair: number): Pick<HiddenFace, 'kind' | 'text'> => {
  const faces = board.filter((face) => face.pair === pair);
  const [one] = faces;
  if (one?.answer) return { kind: 'text', text: one.answer };
  return faces.find(({ kind }) => kind === 'picture') ?? faces.find(({ kind }) => kind === 'text')!;
};

/** What to do or what happened, and a smaller line under it. */
function saying(
  play: Play,
  board: HiddenBoard,
  text: ReturnType<typeof useTranslation>['gameScreen']['magpieMemory'],
): string[] {
  const { phase, turn, again, found, turns, open, shows } = play;
  if (shows) return [text.watch, phase === 'seen' ? text.pair : text.shows];
  const child = turn === 'child';
  switch (phase) {
    case 'mine':
    case 'shown':
      if (again) return [text.goOn];
      return turns === 0 && found.length === 0
        ? [text.start, play.board > 0 ? text.newBoard : text.rule]
        : [text.yourTurn];
    case 'seen':
      return [child ? text.noPair : text.magpieNoPair];
    case 'taken': {
      const faces = open.map((heap) => faceAt(board, play, heap));
      const sum = faces.find(({ kind }) => kind === 'sum');
      const other = faces.find((face) => face !== sum)!;
      const found = sum ? `${sum.name} = ${other.name}` : other.name.toUpperCase();
      return [found, child ? text.yours : text.magpieFound];
    }
    case 'flies':
      return [text.magpieTurn];
    case 'swaps':
      return [text.watch, text.swaps];
    case 'over':
    case 'lost': {
      const [mine, its] = [countOf(play, 'child'), countOf(play, 'magpie')];
      const result = text.result.replace('{child}', String(mine)).replace('{magpie}', String(its));
      return [mine > its ? text.won : mine === its ? text.draw : text.lost, result];
    }
  }
}
