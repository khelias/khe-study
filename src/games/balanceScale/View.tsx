/**
 * Kaalud in the lit world (ADR 0008). The squirrel holds the scale level while the child loads the
 * short pan from the weights on the pier; "Lase lahti!" lets go, and the scale tips by how much is
 * missing. A wrong load stays on the pan to be mended.
 */
import React, { useEffect, useRef, useState } from 'react';
import { keptOf, usePlaySessionStore } from '../../stores/playSessionStore';
import type { GameViewProps } from '../registry';
import type { BalanceScaleProblem } from '../../types/game';
import { playMoment, playSound } from '../../engine/audio';
import { markFirst, useFirstMove } from '../../components/markFirst';
import { PaidHintButtons } from '../../components/shared';
import { Sprite } from '../../components/world/Sprite';
import { WorldStage } from '../../components/world/WorldStage';
import { MARKS, pieceBox, type PieceName } from '../../components/world/pictures';
import { useProfileText } from '../../hooks/useProfileText';
import { useTranslation } from '../../i18n/useTranslation';
import { GAME_CONFIG } from '../data';
import { panSums } from './generator';
import { isPanFull, overweight, piecesPerWeight, tiltFor } from './load';

type Side = 'left' | 'right';
/** held: the squirrel has the rope; swinging: just let go; tipped: a wrong load, until it changes. */
type Phase = 'held' | 'swinging' | 'tipped' | 'level';

/** As long as `.world-swing` moves. */
const SETTLE_MS = 1100;
const PAN_WIDTH = 118;
const PIER_FOOT = MARKS.pier + 5;
const SQUIRREL = { x: 236, y: 407 };
const SIGN = { left: -1, right: 1 };

const POSES: Record<Phase, PieceName> = {
  held: 'squirrel-hold',
  swinging: 'squirrel-oops',
  tipped: 'squirrel-oops',
  level: 'squirrel-happy',
};

const PICTURES: Record<number, PieceName> = {
  1: 'weight-1',
  2: 'weight-2',
  5: 'weight-5',
  10: 'weight-10',
};

const weightPicture = (weight: number): PieceName => PICTURES[weight] ?? 'weight-known';

interface WeightProps {
  name: PieceName;
  weight: number;
  mark?: string;
  /** The middle of the weight in its box, which is as tall as its picture. */
  x: number;
  size?: number;
}

/**
 * A weight with its number. Placed from the picture, not the button's edge: index.css makes every
 * button at least 44px, which a small weight on the pan is not.
 */
const Weight: React.FC<WeightProps> = ({ name, weight, mark, x, size = 1 }) => {
  const { top, height } = pieceBox(name, { x: 0, y: 0 }, size);
  const fontSize = Math.max(13, height * (mark ? 0.27 : 0.36));
  return (
    <>
      <Sprite name={name} at={{ x, y: -top }} size={size} standIn />
      <span
        className={`pointer-events-none absolute -translate-x-1/2 whitespace-nowrap font-bold leading-none ${name === 'weight-1' ? 'text-ink' : 'text-white'}`}
        style={{ left: x, top: height * 0.77 - fontSize, fontSize }}
      >
        {mark ?? weight}
      </span>
    </>
  );
};

interface PanPiece {
  key: string;
  /** Left out: the place of a weight the child has yet to lay. */
  weight?: number;
  /** What a weight says in place of its number. */
  mark?: string;
  /** Set on the child's own pieces: which of the load's weights it is. */
  taken?: number;
}

const pictureOf = ({ weight, taken }: PanPiece): PieceName =>
  weight === undefined || taken === undefined ? 'weight-known' : weightPicture(weight);

/** Up to four pieces in front and the rest behind them, drawn first, each in a slot as wide. */
function arrange(pieces: readonly PanPiece[]) {
  const front = pieces.length <= 3 ? pieces.length : Math.ceil(pieces.length / 2);
  const slot = PAN_WIDTH / Math.max(front, 2);
  const widest = Math.max(...pieces.map((one) => pieceBox(pictureOf(one)).width));
  const size = Math.min(0.66, slot / widest);
  const row = (some: readonly PanPiece[], y: number) =>
    some.map((one, i) => ({ ...one, x: (i - (some.length - 1) / 2) * slot, y }));
  const behind = -30 * (size / 0.4) ** 0.5 - 3;
  return {
    size,
    slot,
    placed: [...row(pieces.slice(front), behind), ...row(pieces.slice(0, front), 6)],
  };
}

interface BalanceScaleViewProps {
  problem: BalanceScaleProblem;
  onAnswer: GameViewProps['onAnswer'];
  soundEnabled: boolean;
  gameType?: string;
  stars?: number;
  spendStars?: (count: number) => boolean;
}

const fresh = (uid: string) => ({
  uid,
  load: [] as number[],
  phase: 'held' as Phase,
  missed: false,
  sumShown: false,
});

export const BalanceScaleView: React.FC<BalanceScaleViewProps> = ({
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
  const text = t.games.balance_scale;
  const paidHints = GAME_CONFIG[gameType ?? 'balance_scale']?.paidHints ?? [];

  // The view stays from task to task; a new one starts with an empty, held pan.
  const [task, setTask] = useState(() => ({
    ...fresh(problem.uid),
    ...keptOf<Partial<ReturnType<typeof fresh>>>('task', problem.uid),
  }));
  if (task.uid !== problem.uid) setTask(fresh(problem.uid));
  const { load, phase, missed, sumShown } = task;
  useEffect(() => {
    const { uid, load, missed, sumShown } = task;
    usePlaySessionStore.getState().keep('task', uid, { load, missed, sumShown });
  }, [task]);

  const settling = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(settling.current), []);

  const { hidden, left, right, mark } = problem.display;
  const known: Record<Side, number[]> = { left, right };
  const fullSide: Side = hidden.side === 'left' ? 'right' : 'left';
  const difference = overweight(problem, load);
  const perWeight = piecesPerWeight(problem);
  const busy = phase === 'swinging' || phase === 'level';
  const full = isPanFull(problem, load);
  /** The largest weight that is not too much, for the hand of the first move. */
  const fits = Math.max(
    ...problem.weights.filter((weight) => overweight(problem, [...load, weight]) <= 0),
  );
  const canLetGo = phase === 'held' && load.length > 0;

  const change = (next: number[]) => {
    if (busy) return;
    playSound(next.length > load.length ? 'lay' : 'take', soundEnabled);
    setTask({ ...task, load: next, phase: 'held' });
  };

  const letGo = () => {
    if (!canLetGo) return;
    playSound('tilt', soundEnabled);
    const right = difference === 0;
    setTask({ ...task, phase: right ? 'level' : 'swinging' });
    settling.current = setTimeout(() => {
      playMoment(right ? 'right' : 'wrong', soundEnabled);
      if (right) {
        onAnswer(true, { revealed: missed });
        return;
      }
      setTask((now) => ({ ...now, phase: 'tipped', missed: true }));
      onAnswer(false);
    }, SETTLE_MS);
  };

  const showSum = () => {
    if (!busy && !sumShown && spendStars?.(paidHints[0]?.cost ?? 1))
      setTask({ ...task, sumShown: true });
  };

  // Positive turns the beam clockwise: the right pan goes down.
  const tilt = phase === 'held' ? 0 : SIGN[hidden.side] * tiltFor(difference);
  const drop = Math.sin((tilt * Math.PI) / 180) * MARKS.arm;
  const beam = pieceBox('beam');

  const panPieces = (side: Side): PanPiece[] => [
    ...known[side].map((weight, i) => ({
      key: `known-${i}`,
      weight,
      mark: side === fullSide && i === 0 ? mark : undefined,
    })),
    ...(side === hidden.side
      ? load.flatMap((weight, i) =>
          Array.from({ length: perWeight }, (_, twin) => ({
            key: `laid-${i}-${twin}`,
            weight,
            taken: i,
          })),
        )
      : []),
  ];

  const renderPan = (side: Side) => {
    const pieces = panPieces(side);
    const waiting: PanPiece[] =
      side === hidden.side && load.length === 0
        ? Array.from({ length: perWeight }, (_, i) => ({ key: `?${i}` }))
        : [];
    const { size, slot, placed } = arrange([...pieces, ...waiting]);
    const plate = MARKS.pivot.y + MARKS.plate;
    return (
      <div
        key={side}
        data-pan={side}
        role="group"
        aria-label={
          pieces.length
            ? text.pan.replace('{weights}', pieces.map((one) => one.mark ?? one.weight).join(' + '))
            : text.emptyPan
        }
        className="world-swing absolute left-0 top-0"
        style={{ transform: `translate(${SIGN[side] * MARKS.arm}px, ${SIGN[side] * drop}px)` }}
      >
        <Sprite name="pan" />
        {placed.map((one) => {
          const { key, weight, taken } = one;
          const at = { x: MARKS.pivot.x + one.x, y: plate + one.y };
          if (weight === undefined) {
            return (
              <span
                key={key}
                aria-hidden
                className="absolute grid h-[42px] w-10 -translate-x-1/2 -translate-y-full place-items-center rounded-lg border-[3px] border-dashed border-ink bg-white/75 text-2xl font-bold leading-none text-ink"
                style={{ left: at.x, top: at.y }}
              >
                ?
              </span>
            );
          }
          const name = pictureOf(one);
          const { top, height } = pieceBox(name, at, size);
          const box = { left: at.x - slot / 2, top, width: slot, height };
          const body = (
            <Weight name={name} weight={weight} mark={one.mark} x={slot / 2} size={size} />
          );
          return taken === undefined ? (
            <span key={key} data-known={weight} className="absolute block" style={box}>
              {body}
            </span>
          ) : (
            <button
              key={key}
              type="button"
              data-laid={weight}
              disabled={busy}
              onClick={() => change(load.filter((_, i) => i !== taken))}
              aria-label={text.takeWeight.replace('{weight}', String(weight))}
              className="world-lay absolute block"
              style={box}
            >
              {body}
            </button>
          );
        })}
      </div>
    );
  };

  const result = difference === 0 ? text.level : difference < 0 ? text.tooLight : text.tooHeavy;
  const verdict = phase === 'held' ? null : result;

  return (
    <div
      data-qa-answer={import.meta.env.DEV ? problem.answer : undefined}
      className="absolute inset-0"
    >
      <WorldStage
        taskKey={problem.uid}
        prompt={
          <>
            <p className="text-balance text-[21px] font-bold leading-tight text-ink">
              {formatText(verdict ?? text.prompt)}
            </p>
            {perWeight > 1 && phase === 'held' && (
              <p className="mt-0.5 text-[15px] font-semibold leading-tight text-ink">
                {formatText(perWeight === 2 ? text.inPairs : text.inThrees)}
              </p>
            )}
            <p role="status" className="sr-only">
              {phase === 'swinging' ? '' : verdict}
            </p>
          </>
        }
        hint={
          paidHints.length > 0 &&
          !sumShown && (
            <PaidHintButtons
              hints={paidHints}
              stars={stars}
              disabled={busy}
              onHintClick={showSum}
              placement="inline"
            />
          )
        }
        side={
          <>
            <Sprite name="pier" />
            {problem.weights.map((weight, i) => {
              const name = weightPicture(weight);
              const x = MARKS.pivot.x + (i - (problem.weights.length - 1) / 2) * 90;
              const { top, width, height } = pieceBox(name, { x, y: PIER_FOOT });
              return (
                <button
                  key={weight}
                  type="button"
                  data-weight={weight}
                  {...markFirst(first && weight === fits)}
                  disabled={busy || full}
                  onClick={() => change([...load, weight])}
                  aria-label={text.layWeight.replace('{weight}', String(weight))}
                  className={`absolute block transition-transform duration-100 active:scale-95 ${full && !busy ? 'opacity-50' : ''}`}
                  style={{ left: x - width / 2, top, width, height }}
                >
                  <Weight name={name} weight={weight} x={width / 2} />
                </button>
              );
            })}
            <button
              type="button"
              data-testid="let-go"
              disabled={!canLetGo}
              onClick={letGo}
              className="absolute left-[75px] top-[562px] h-14 w-[240px] world-go rounded-full text-[22px] font-bold text-ink transition-transform duration-100 active:scale-95"
            >
              {formatText(text.letGo)}
            </button>
          </>
        }
      >
        <Sprite name="raft" />
        <Sprite
          name="beam"
          className="world-swing"
          style={{
            transform: `rotate(${tilt}deg)`,
            transformOrigin: `${MARKS.pivot.x - beam.left}px ${MARKS.pivot.y - beam.top}px`,
          }}
        />
        {renderPan('left')}
        {renderPan('right')}
        <Sprite
          key={POSES[phase]}
          name={POSES[phase]}
          at={SQUIRREL}
          act={phase === 'level' ? 'sing' : undefined}
          className={phase === 'level' ? 'world-hop' : ''}
        />
        {sumShown && (
          <p
            className="absolute w-24 -translate-x-1/2 rounded-full bg-surface py-1 text-center text-base font-bold text-ink"
            style={{ left: MARKS.pivot.x + SIGN[fullSide] * MARKS.arm, top: 326 }}
          >
            {text.sum.replace('{sum}', String(panSums(problem, 0)[fullSide]))}
          </p>
        )}
      </WorldStage>
    </div>
  );
};
