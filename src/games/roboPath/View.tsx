/**
 * Roborada in the lit world (ADR 0008): the child lays cards in a row, the robot does them one after
 * another on a board of slabs, and what went wrong is mended card by card.
 */
import React, { useEffect, useRef } from 'react';
import { ArrowUp, CornerUpLeft, CornerUpRight, Delete, Play } from 'lucide-react';
import {
  endFirstMove,
  markAsked,
  markFirst,
  markNudge,
  useFirstMove,
} from '../../components/markFirst';
import { PaidHintButtons } from '../../components/shared';
import { WorldFrame } from '../../components/world/WorldFrame';
import { runCards } from '../../engine/roboRun';
import { useProfileText } from '../../hooks/useProfileText';
import { useTranslation } from '../../i18n/useTranslation';
import type { RoboCard, RoboPathProblem, RoboTask } from '../../types/game';
import { GAME_CONFIG } from '../data';
import { layMeadow } from '../mathSnake/layout';
import { MeadowBackdrop } from '../mathSnake/MeadowBackdrop';
import type { GameViewProps } from '../registry';
import { Board } from './Board';
import { CARD, cornerOf, layRobo, promptEnd, SLAB } from './layout';
import { ROBO_PICTURES } from './pictures';
import { isFor, nextKey, pressed, useRobo, waitsForPlay, type Robo, type RoboKey } from './useRobo';

const KEYS: Record<string, { go: RoboKey; turns: RoboKey | null }> = {
  ArrowRight: { go: { kind: 'go', way: 0 }, turns: { kind: 'turn', by: 1 } },
  ArrowDown: { go: { kind: 'go', way: 1 }, turns: null },
  ArrowLeft: { go: { kind: 'go', way: 2 }, turns: { kind: 'turn', by: -1 } },
  ArrowUp: { go: { kind: 'go', way: 3 }, turns: { kind: 'ahead' } },
};
/** From the arrow up to each way. */
const TURNED = [90, 180, 270, 0] as const;

interface RoboPathViewProps extends Omit<GameViewProps, 'problem'> {
  problem: RoboPathProblem;
  stars?: number;
  spendStars?: (count: number) => boolean;
}

export const RoboPathView: React.FC<RoboPathViewProps> = ({
  problem,
  onAnswer,
  soundEnabled,
  stars = 0,
  spendStars,
  paused = false,
}) => {
  const t = useTranslation();
  const { formatText } = useProfileText();
  const text = t.games.robo_path;
  const ready = ROBO_PICTURES.useReady();
  const toShow = useFirstMove();
  const hints = GAME_CONFIG.robo_path?.paidHints ?? [];
  const { now, press, pick, erase, go, say, help } = useRobo(problem, {
    ready,
    paused,
    soundEnabled,
    onAnswer,
  });
  const { phase, turn, cards, picked, card } = now;
  const task = problem.tasks[turn]!;
  const asks = task.kind === 'where';
  const lays = phase === 'lay' && !asks;
  const [line = '', more = ''] = saying(now, task, text).map((one) => formatText(one));

  const keysRef = useRef({ press, erase, go });
  useEffect(() => {
    keysRef.current = { press, erase, go };
  });
  const { turns } = task;
  useEffect(() => {
    const down = (event: KeyboardEvent) => {
      if (event.metaKey || event.ctrlKey || event.altKey) return;
      const on = event.target instanceof Element ? event.target : null;
      if (on?.closest('[role="dialog"]')) return;
      const key = KEYS[event.key]?.[turns ? 'turns' : 'go'];
      if (key) keysRef.current.press(key);
      else if (event.key === 'Backspace') keysRef.current.erase();
      else if (event.key === 'Enter' && !on?.closest('button')) keysRef.current.go();
      else return;
      event.preventDefault();
    };
    window.addEventListener('keydown', down);
    return () => window.removeEventListener('keydown', down);
  }, [turns]);

  const buyHint = () => {
    const cost = hints[0]?.cost;
    if (cost) help(() => spendStars?.(cost) ?? false);
  };
  const nameOf = (one: RoboCard): string =>
    one.kind === 'turn'
      ? one.by === 1
        ? text.turnRight
        : text.turnLeft
      : `${one.kind === 'ahead' ? text.ahead : text.ways[one.way]} ${one.steps}`;

  // The hand lays the first board's whole row, and then sends the robot; who got home by a way of its
  // own needs it no more.
  const shown = toShow && turn === 0 && lays && task.kind === 'go' ? nextKey(task, cards) : null;
  useEffect(() => {
    if (toShow && turn > 0) endFirstMove();
  }, [toShow, turn]);
  const keyFor = (of: RoboKey, at: string) => {
    const laid: RoboCard = of.kind === 'turn' ? of : { ...of, steps: 1 };
    const first = shown !== null && shown !== 'play' && isFor(of, shown);
    return (
      <button
        type="button"
        aria-label={nameOf(laid).replace(/ 1$/, '')}
        aria-disabled={!lays || !pressed(now, of, task) || undefined}
        onClick={() => press(of)}
        {...markFirst(first, 'from', true)}
        className="ui-btn min-h-0 px-0"
        style={{ gridArea: at, height: '100%' }}
      >
        <Face card={laid} size={32} />
      </button>
    );
  };

  return (
    <div
      className="absolute inset-0 isolate"
      data-qa-answer={
        import.meta.env.DEV
          ? JSON.stringify(asks ? runCards(task, task.cards).end.cell : task.answer)
          : undefined
      }
    >
      <WorldFrame
        taskKey={`${problem.uid} ${turn}`}
        ready={ready}
        status={[line, more].filter(Boolean).join(' ')}
        promptTo={(safe) => promptEnd(safe, task)}
        prompt={
          <div className="text-balance">
            <p>{line}</p>
            {more && <p className="world-prompt-sub">{more}</p>}
          </div>
        }
        hint={
          <PaidHintButtons
            hints={hints}
            stars={stars}
            isOff={() => !lays || runCards(task, cards).how === 'home'}
            onHintClick={buyHint}
            placement="inline"
          />
        }
      >
        {(screen, safe) => {
          const layout = layRobo(safe, task);
          const { hand } = layout;
          const { grass, trees } = layMeadow(screen, safe);
          return (
            <div className="absolute inset-0 isolate select-none overflow-clip">
              <MeadowBackdrop grass={grass} trees={trees} />
              <div
                key={turn}
                data-testid="robo-board"
                className="robo-board absolute left-0 top-0 isolate"
                style={cornerOf(layout)}
              >
                <span
                  aria-hidden
                  {...markAsked}
                  className="absolute left-0 top-0"
                  style={{ width: task.width * SLAB.width, height: task.height * SLAB.height }}
                />
                <Board
                  task={task}
                  robo={now}
                  onSay={asks ? say : null}
                  slabName={({ x, y }) =>
                    text.slab.replace('{row}', String(y + 1)).replace('{n}', String(x + 1))
                  }
                />
              </div>
              <div
                className="absolute"
                style={{ left: hand.left, top: hand.top, width: hand.width }}
              >
                <div
                  data-testid="robo-cards"
                  className="flex flex-wrap items-center justify-center"
                  style={{ gap: CARD.gap, marginBottom: 10 }}
                >
                  {task.laps > 1 && (
                    <span className="world-say rounded-lg px-2 text-2xl font-bold text-ink">
                      {task.laps} ×
                    </span>
                  )}
                  {Array.from({ length: task.slots }, (_, i) => {
                    const laid = cards[i];
                    const size = { width: CARD.width, height: CARD.height };
                    return laid ? (
                      <button
                        key={i}
                        type="button"
                        data-testid="robo-card"
                        aria-label={`${i + 1}: ${nameOf(laid)}`}
                        aria-pressed={picked === i}
                        aria-disabled={!lays || undefined}
                        onClick={() => pick(i)}
                        className={`robo-card ${card === i || (asks && phase === 'lay' && i < now.shown) ? 'robo-now' : ''} ${picked === i ? 'robo-picked' : ''}`}
                        style={size}
                      >
                        <Face card={laid} size={26} counted />
                      </button>
                    ) : (
                      <span key={i} aria-hidden className="robo-place" style={size} />
                    );
                  })}
                </div>
                {!asks && (
                  <div
                    className="grid gap-2"
                    style={{
                      gridTemplateAreas: turns ? '"x a g" "l . r"' : '"x u g" "l d r"',
                      gridTemplateColumns: 'repeat(3, minmax(0, 1fr))',
                      gridAutoRows: hand.key,
                    }}
                  >
                    {turns ? (
                      <>
                        {keyFor({ kind: 'ahead' }, 'a')}
                        {keyFor({ kind: 'turn', by: -1 }, 'l')}
                        {keyFor({ kind: 'turn', by: 1 }, 'r')}
                      </>
                    ) : (
                      <>
                        {keyFor({ kind: 'go', way: 3 }, 'u')}
                        {keyFor({ kind: 'go', way: 2 }, 'l')}
                        {keyFor({ kind: 'go', way: 1 }, 'd')}
                        {keyFor({ kind: 'go', way: 0 }, 'r')}
                      </>
                    )}
                    {task.kind === 'go' && (
                      <button
                        type="button"
                        aria-label={text.erase}
                        aria-disabled={!lays || cards.length === 0 || undefined}
                        onClick={erase}
                        className="ui-btn min-h-0 px-0"
                        style={{ gridArea: 'x', height: '100%' }}
                      >
                        <Delete size={28} strokeWidth={2.5} aria-hidden />
                      </button>
                    )}
                    <button
                      type="button"
                      data-testid="robo-go"
                      {...markFirst(shown === 'play')}
                      {...markNudge(waitsForPlay(now, task))}
                      aria-label={text.go}
                      aria-disabled={!lays || cards.length === 0 || undefined}
                      onClick={go}
                      className={`ui-btn min-h-0 px-0 ${lays && cards.length > 0 ? 'ui-btn-primary' : ''}`}
                      style={{ gridArea: 'g', height: '100%' }}
                    >
                      <Play size={32} fill="currentColor" aria-hidden />
                    </button>
                  </div>
                )}
              </div>
            </div>
          );
        }}
      </WorldFrame>
    </div>
  );
};

/** An arrow, and beside it how many steps. */
const Face: React.FC<{ card: RoboCard; size: number; counted?: boolean }> = ({
  card,
  size,
  counted = false,
}) => {
  const Icon = card.kind === 'turn' ? (card.by === 1 ? CornerUpRight : CornerUpLeft) : ArrowUp;
  return (
    <>
      <Icon
        size={size}
        strokeWidth={3}
        aria-hidden
        style={card.kind === 'go' ? { rotate: `${TURNED[card.way]}deg` } : undefined}
      />
      {counted && card.kind !== 'turn' && card.steps > 1 && (
        <span className="text-xl font-bold tabular-nums">{card.steps}</span>
      )}
    </>
  );
};

/** What to do or what happened, and under it what is special about this board. */
function saying(
  { phase, why, helped, shown }: Robo,
  task: RoboTask,
  text: ReturnType<typeof useTranslation>['games']['robo_path'],
): string[] {
  if (phase === 'joy') return [task.kind === 'where' ? text.right : text.home];
  if (phase === 'run') return [text.runs];
  if (phase === 'stop' && why) {
    return {
      bump: [task.kind === 'mend' ? text.stillWrong : text.bump],
      nuts: [text.nutLeft],
      short: [text.short],
      wrong: [text.notHere],
      home: [],
    }[why];
  }
  if (task.kind === 'where') return [text.where, shown > 0 ? text.shown : text.tapSlab];
  const first = task.kind === 'mend' ? (task.faults > 1 ? text.mendTwo : text.mend) : text.lead;
  if (task.kind === 'mend' && !helped) return [first, text.tapCard];
  if (task.laps > 1) return [first, text.laps.replace('{n}', String(task.laps))];
  if (task.turns) return [first, text.turns];
  if (task.key) return [first, text.keyFirst];
  if (task.ice.length > 0) return [first, text.ice];
  if (task.nuts.length > 0) return [first, text.nuts];
  if (task.numbers) return [first, text.numbers];
  return [first];
}
