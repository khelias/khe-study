/**
 * Öine metsakoor in the lit world (ADR 0008): a dark clearing calls, and the child touches those it hears.
 * They come to the fire, the night turns to dawn, and at last all of them are the child's own choir.
 */
import React, { useEffect, useMemo, useState } from 'react';
import { Ear } from 'lucide-react';
import { useHush } from '../../components/animals/voices';
import { markAsked, markFirst, useFirstMove } from '../../components/markFirst';
import { PaidHintButtons, SignButton } from '../../components/shared';
import { fetchPictures, usePictures } from '../../components/world/pictureSet';
import { WorldFrame } from '../../components/world/WorldFrame';
import { askedIn, isNightTask, type ChoirTask } from '../../engine/forestChoir';
import type { ForestAnimal } from '../../engine/ownForest';
import { usePress } from '../../hooks/usePress';
import { useTranslation } from '../../i18n/useTranslation';
import type { ForestChoirProblem } from '../../types/game';
import { clamp } from '../../utils/clamp';
import { fill } from '../../utils/fill';
import { callOf } from '../ownForest/calls';
import { member } from '../ownForest/cast';
import { inFlight, look, type Going } from '../ownForest/pictures';
import { ScreenContext } from '../ownForest/Help';
import { NameTag, Walker } from '../ownForest/Stage';
import { about, large, nameOf } from '../ownForest/words';
import type { GameViewProps } from '../registry';
import { FOREST_CHOIR_CONFIG } from './config';
import { CLEARINGS, layChoir, seated, type ChoirLayout, type Spot } from './layout';
import { nightOf, useChoir } from './useChoir';
import './choir.css';

interface ForestChoirViewProps extends Omit<GameViewProps, 'problem'> {
  problem: ForestChoirProblem;
  stars?: number;
  spendStars?: (count: number) => boolean;
}

const HINTS = FOREST_CHOIR_CONFIG.paidHints ?? [];

/** How it gets there: on the wing if it can, or else on its feet. */
const goes = (id: ForestAnimal, going: Going) =>
  (going && inFlight(id, going)) || look(id, 'summer', going);

/** Tells those who walk when the screen is turned, so that they are at once where they belong. */
const Turns: React.FC<{ width: number; height: number; children: React.ReactNode }> = ({
  width,
  height,
  children,
}) => {
  const screen = useMemo(() => ({ width, height }), [width, height]);
  return <ScreenContext value={screen}>{children}</ScreenContext>;
};

/** Everyone the round brings. */
const everyoneIn = (tasks: readonly ChoirTask[]): ForestAnimal[] => [
  ...new Set(tasks.flatMap(({ shapes }) => shapes.map(({ id }) => id))),
];

const TouchAt: React.FC<{
  id: ForestAnimal;
  at: Spot;
  wide: number;
  first?: boolean;
  pressed?: boolean;
  /** The lamp shows it. */
  shown?: boolean;
  onTouch: () => void;
}> = ({ id, at, wide, first = false, pressed, shown = false, onTouch }) => {
  const press = usePress(onTouch);
  const tall = Math.max(48, wide);
  return (
    <button
      type="button"
      data-testid="choir-who"
      data-who={id}
      aria-label={large(nameOf(id))}
      aria-pressed={pressed}
      aria-current={shown || undefined}
      className="choir-touch"
      style={{
        left: at.x - wide / 2,
        top: at.y - tall * 0.92,
        width: wide,
        height: tall,
        zIndex: 2000 + Math.round(at.y),
      }}
      {...markFirst(first)}
      {...press}
    />
  );
};

export const ForestChoirView: React.FC<ForestChoirViewProps> = ({
  problem: { uid, tasks },
  onAnswer,
  soundEnabled,
  stars = 0,
  spendStars,
  paused = false,
}) => {
  const text = useTranslation().games.forest_choir;
  const everyone = everyoneIn(tasks);
  const drawn = CLEARINGS.useReady();
  const [begun] = useState(() => nightOf(uid, tasks));
  // It begins with those who are there first, since the whole night's pictures are 3 MB; the rest come behind them.
  const [there] = useState(() =>
    [...begun.byFire, ...tasks[begun.turn]!.shapes.map(({ id }) => id)].map(
      (id) => look(id, 'summer').url,
    ),
  );
  const ready = usePictures(there) && drawn;
  useEffect(() => {
    if (ready)
      fetchPictures(
        everyoneIn(tasks).flatMap((id) => [
          look(id, 'summer').url,
          goes(id, 'left').url,
          goes(id, 'right').url,
        ]),
      );
  }, [ready, tasks]);
  useHush(soundEnabled);
  const play = useChoir({
    uid,
    tasks,
    begun,
    everyone,
    ready,
    paused,
    soundEnabled,
    onAnswer,
  });
  const { night, task, answers, silent, sounding, target } = play;
  const { phase, turn, byFire, found, tried, said, sings, shown } = night;
  const first = useFirstMove() && phase === 'calls';
  const ending = phase === 'end';
  const bySong = task.sort === 'silent' && !ending;
  const does = (id: ForestAnimal) => callOf(id).does;
  const left = task.bar.calls.length - found.length;

  const say = ending
    ? text.yours
    : said
      ? about(text[said.what], said.who, { does: does(said.who) })
      : bySong
        ? phase === 'sings'
          ? text.sing
          : phase === 'cloud'
            ? text.cloud
            : text.silent
        : task.sort === 'order'
          ? text.order
          : task.bar.calls.length === 1
            ? text.who
            : text.all;
  const words =
    silent && !ending && phase !== 'done' && phase !== 'cloud'
      ? large(sounding.map((id) => fill(text.someone, { does: does(id) })).join(', '))
      : undefined;
  const more = ending
    ? text.touch
    : (words ??
      (phase === 'calls' && !said && !isNightTask(turn) && isNightTask(turn - 1)
        ? text.dawn
        : phase === 'calls' && found.length > 0 && left > 0
          ? fill(text.left, { count: left })
          : undefined));

  /** Everyone there is on the screen now, each once, so that one walks from its place to the fire. */
  const cast = [
    ...byFire.map((id, i) => ({ id, seat: i, spot: 0 })),
    ...(bySong || ending ? [] : task.shapes)
      .filter(({ id }) => !byFire.includes(id))
      .map(({ id, spot }) => ({ id, seat: -1, spot })),
  ];
  const isLit = (id: ForestAnimal) => found.includes(id) || tried.includes(id) || answers === id;
  const isShown = (id: ForestAnimal) => shown === id && target === id;
  const dawns = ending || !isNightTask(turn);
  return (
    <WorldFrame
      taskKey={`${uid} ${turn}`}
      ready={ready}
      prompt={
        <>
          <p className="text-balance">{say}</p>
          {more && <p className="world-prompt-sub text-balance">{more}</p>}
        </>
      }
      status={[say, more].filter(Boolean).join(' ')}
      hint={
        <PaidHintButtons
          hints={HINTS}
          stars={stars}
          isOff={() => !target || shown === target}
          onHintClick={() => play.help(() => spendStars?.(HINTS[0]!.cost) ?? false)}
          placement="inline"
        />
      }
      className="choir"
    >
      {(screen, safe) => {
        const layout: ChoirLayout = layChoir(screen, safe, askedIn(tasks));
        const seats = seated(layout, byFire);
        const { picture, fire } = layout;
        const reach = clamp(78 * layout.spots[4]!.size, 60, 96);
        return (
          <Turns {...screen}>
            <div
              data-testid="choir"
              data-phase={phase}
              data-turn={turn}
              data-target={import.meta.env.DEV ? target : undefined}
              className="absolute inset-0 isolate"
            >
              <div aria-hidden className="absolute inset-0 isolate">
                <div
                  className={`choir-sky ${dawns ? 'choir-dawn' : ''}`}
                  style={{ height: layout.shore }}
                >
                  <i className="choir-morning" />
                  <i className="choir-stars" />
                  <i className="choir-moon" />
                </div>
                <img
                  src={layout.url}
                  alt=""
                  draggable={false}
                  className="absolute max-w-none"
                  style={picture}
                />
                <div className={`choir-light ${dawns ? 'choir-light-on' : ''}`} />
              </div>
              <span
                aria-hidden
                className="star-fire absolute"
                style={{ left: fire.x, top: fire.y - 10 * fire.size }}
              />
              {cast.map(({ id, seat, spot }) => {
                const there = seat < 0;
                const at = there ? layout.spots[spot]! : seats[seat]!;
                const own = there
                  ? clamp(member(id).size, 0.74, 1.08)
                  : clamp(member(id).size, 0.7, 0.84);
                const high = 92 * own * at.size + 26;
                const calls =
                  answers === id ||
                  (phase === 'sings' && task.bar.calls.some((one) => one.id === id)) ||
                  (ending && sings.includes(id));
                const dims =
                  (phase === 'less' && !task.bar.calls.some((one) => one.id === id)) ||
                  (ending && !sings.includes(id));
                return (
                  <Walker
                    key={id}
                    id={id}
                    season="summer"
                    x={at.x}
                    y={at.y}
                    size={at.size * own}
                    z={Math.round(at.y)}
                    pace={inFlight(id, 'left') ? 260 : 170}
                    aloft={at.aloft}
                    drawn={(going) => goes(id, going)}
                    act={calls ? 'sing' : 'idle'}
                    className={`choir-one ${there ? 'choir-comes' : ''} ${there && !isLit(id) ? 'choir-dark' : ''} ${tried.includes(id) ? 'choir-tried' : ''} ${dims ? 'choir-dims' : ''} ${isShown(id) ? 'choir-hint' : ''}`}
                  >
                    {(answers === id ||
                      (there && (layout.low ? said?.who === id : found.includes(id)))) && (
                      // Up in a tree its name would go under what is asked.
                      <NameTag name={nameOf(id)} up={at.y - high < layout.words ? -4 : high} />
                    )}
                  </Walker>
                );
              })}
              <div
                aria-hidden
                className={`choir-cloud ${phase === 'cloud' ? 'choir-cloud-on' : ''}`}
              />
              {phase === 'calls' &&
                task.shapes.map(({ id, spot }) => (
                  <TouchAt
                    key={`${turn} ${id}`}
                    id={id}
                    at={layout.spots[spot]!}
                    wide={reach}
                    first={first && id === target}
                    shown={isShown(id)}
                    onTouch={() => play.touch(id)}
                  />
                ))}
              {(phase === 'less' || ending) &&
                byFire.map((id, i) => (
                  <TouchAt
                    key={`fire ${id}`}
                    id={id}
                    at={seats[i]!}
                    // In a tree they sit close to one another.
                    wide={
                      seats[i]!.aloft
                        ? Math.min(48, layout.apart)
                        : Math.max(48, 84 * seats[i]!.size)
                    }
                    pressed={ending ? sings.includes(id) : undefined}
                    shown={isShown(id)}
                    onTouch={() => play.touch(id)}
                  />
                ))}
              <div
                className="choir-sign"
                style={
                  ending
                    ? { right: 12, top: fire.y - 76 }
                    : { left: safe.left + 12, top: safe.top + 8 }
                }
              >
                {ending ? (
                  <SignButton
                    sign="done"
                    main
                    size={76}
                    label={text.done}
                    data-testid="choir-done"
                    onClick={play.finish}
                  />
                ) : (
                  <button
                    type="button"
                    className="ui-sign"
                    style={{ width: 52, height: 52 }}
                    aria-label={text.hear}
                    data-testid="choir-hear"
                    disabled={phase === 'done' || phase === 'cloud'}
                    onClick={play.hear}
                    {...markAsked}
                  >
                    <Ear size={28} strokeWidth={2.6} aria-hidden />
                  </button>
                )}
              </div>
            </div>
          </Turns>
        );
      }}
    </WorldFrame>
  );
};
