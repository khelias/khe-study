/**
 * Sild in the lit world (ADR 0008): a gap is bridged to the exact length with logs marked in mixed
 * units, a trough is filled the same way, and a herd crosses a bridge that holds only so much.
 */
import React, { useRef } from 'react';
import { markAsked, markFirst, markNudge, useFirstMove } from '../../components/markFirst';
import type { Point } from '../../components/oak/layout';
import { Piece as OakPiece } from '../../components/oak/Piece';
import { PaidHintButtons, SignButton } from '../../components/shared';
import { FlatPiece } from '../../components/world/FlatPiece';
import { HandOver } from '../../components/world/HandOver';
import { BACKGROUND } from '../../components/world/pictures';
import { WorldFrame } from '../../components/world/WorldFrame';
import { animalName } from '../../curriculum/packs/language/spatialSentences';
import {
  fitting,
  isStuck,
  restOf,
  sumOf,
  type BridgeTask,
  type HerdAnimal,
  type Mark,
} from '../../engine/bridge';
import { useMediaQuery } from '../../hooks/useMediaQuery';
import { useProfileText } from '../../hooks/useProfileText';
import { getLocale } from '../../i18n';
import { useTranslation } from '../../i18n/useTranslation';
import type { UnitConversionProblem } from '../../types/game';
import { GAME_CONFIG } from '../data';
import type { GameViewProps } from '../registry';
import { pieceBox as runBox, pieceUrl as runUrl } from '../shapeDash/pictures';
import { Beam, BridgePiece, Goer, Planks, Splash, Trough } from './Laid';
import {
  FALL,
  falling,
  goersAt,
  layBridge,
  layLogPile,
  layLogs,
  layPile,
  sagOf,
  shareOver,
  splashAfter,
  type BridgeLayout,
} from './layout';
import { BRIDGE } from './pictures';
import { Pick, type Kind } from './Pile';
import { useBridge, type Play } from './useBridge';

const KIND: Record<BridgeTask['kind'], Kind> = {
  gap: 'log',
  boardwalk: 'stack',
  trough: 'jug',
  load: 'animal',
};
/** As it is written on a log and on the sign: a number stays with its unit. */
const write = (mark: Mark) => mark.map(({ count, unit }) => `${count}\u00a0${unit}`).join(' ');
const move = ({ x, y }: Point) => `translate(${x}px, ${y}px)`;
interface UnitConversionViewProps extends Omit<GameViewProps, 'problem'> {
  problem: UnitConversionProblem;
  stars?: number;
  spendStars?: (count: number) => boolean;
}

export const UnitConversionView: React.FC<UnitConversionViewProps> = ({
  problem,
  onAnswer,
  soundEnabled,
  stars = 0,
  spendStars,
  paused = false,
}) => {
  const t = useTranslation();
  const locale = getLocale();
  const { formatText } = useProfileText();
  const text = t.games.unit_conversion;
  const ready = BRIDGE.useReady();
  const hints = GAME_CONFIG.unit_conversion?.paidHints ?? [];
  /** Whoever asks for less motion sees who crosses only where they stand. */
  const still = useMediaQuery('(prefers-reduced-motion: reduce)');

  const layoutRef = useRef<BridgeLayout | null>(null);
  const goersRef = useRef<HTMLDivElement>(null);
  const { play, toggle, go, showRest } = useBridge(
    problem,
    { ready, paused, soundEnabled, onAnswer },
    (crossing, crowd, share) => {
      const layout = layoutRef.current;
      const goers = goersRef.current?.children;
      if (!layout || !goers || still) return;
      goersAt(layout, crossing, crowd, share).forEach((at, i) => {
        const goer = goers[i];
        if (goer instanceof HTMLElement) goer.style.transform = move(at);
      });
    },
  );
  const { phase, taken, gone, turn } = play;
  const task = problem.tasks[turn]!;
  const load = task.kind === 'load';
  const trough = task.kind === 'trough';
  const kind = load && task.carts ? 'cart' : KIND[task.kind];
  const picks = phase === 'pick';
  const toShow = useFirstMove() ? fitting(task)[0] : undefined;
  const sum = sumOf(task.pieces, taken);
  /** The last piece laid, when nothing more would fit beside it. */
  const back = picks && isStuck(task, taken) ? taken[taken.length - 1] : undefined;

  const speak = (mark: Mark) =>
    mark
      .map(({ count, unit }) => {
        const { units, unitsOne } = t.unitConversion;
        return `${count} ${(count === 1 ? unitsOne : units)[unit]}`;
      })
      .join(' ');
  const nameOf = (who: HerdAnimal) => (who === 'fox' ? text.fox : animalName(who, locale));
  const much = write(restOf(task, taken));
  const [first = '', more = ''] = saying(task, play, text).map((line) =>
    formatText(line.replace('{much}', much)),
  );

  const buyHint = () => {
    const cost = hints[0]?.cost;
    if (cost) showRest(() => spendStars?.(cost) ?? false);
  };

  return (
    <div
      className="absolute inset-0 isolate"
      data-qa-goal={import.meta.env.DEV ? task.goal : undefined}
    >
      <WorldFrame
        taskKey={`${problem.uid} ${turn} ${gone.length > 0}`}
        ready={ready}
        status={[first, more, picks && taken.length === 0 && `${text.sign}: ${speak(task.mark)}`]
          .filter(Boolean)
          .join(' ')}
        prompt={
          <div>
            <p className="text-balance">{first}</p>
            {more && <p className="world-prompt-sub text-balance">{more}</p>}
          </div>
        }
        hint={
          <PaidHintButtons
            hints={hints}
            stars={stars}
            isOff={() => !picks || play.hinted}
            onHintClick={buyHint}
            placement="inline"
          />
        }
      >
        {(screen, safe) => {
          const layout = layBridge(screen, safe);
          const { deck, lake, banks, shore, sign, squirrel, animal, pile } = layout;
          const { cells: places, go: button } = layPile(pile, task.pieces.length, load);
          const cells =
            kind === 'log' ? layLogPile(layout, task, ({ mark }) => write(mark)) : places;
          const deep = sagOf(task, taken, deck.thick);
          const breaks = phase === 'over' && load;
          const there = phase === 'drinks' || (still && !load && phase === 'walk');
          const goers = goersAt(layout, task, taken, !there ? 0 : trough ? 1 : shareOver(layout));
          const happy = phase !== 'over' && phase !== 'left';
          const written = write(task.mark);
          return (
            <HandOver layout={layout} layoutRef={layoutRef}>
              <img
                src={BACKGROUND.url}
                alt=""
                draggable={false}
                className="absolute max-w-none"
                style={lake}
              />
              {(['left', 'right'] as const).map((which) => (
                <FlatPiece
                  key={which}
                  url={runUrl(`pool-${which}`)}
                  box={runBox(`pool-${which}`)}
                  {...banks[which]}
                />
              ))}
              {!load && !trough && phase !== 'walk' && (
                <span
                  aria-hidden
                  className="absolute border-x-4 border-white"
                  style={{
                    left: deck.left,
                    width: deck.right - deck.left,
                    top: deck.y + deck.thick + 6,
                    height: 14,
                  }}
                >
                  <span className="absolute inset-x-0 top-1/2 h-[3px] -translate-y-1/2 bg-white" />
                  {/* Where the first log begins, so that the hand leaves the sign in the middle to be read. */}
                  <span
                    {...markFirst(toShow !== undefined, 'to')}
                    className="absolute left-1/5 top-1/2"
                  />
                </span>
              )}
              {(load || trough) && <Planks layout={layout} deep={deep} breaks={breaks} />}
              <OakPiece
                key={happy ? 'happy' : 'oops'}
                name={happy ? 'squirrel-happy' : 'squirrel-oops'}
                {...squirrel}
                act={happy && !picks ? 'sing' : undefined}
                className={happy && !picks ? 'world-hop' : ''}
              />
              {trough && <Trough at={layout.trough} share={sum / task.goal} />}
              {!load && !trough && (
                <Logs
                  layout={layout}
                  logs={layLogs(layout, task, taken, ({ mark }) => write(mark))}
                  sinks={phase === 'over'}
                  off={!picks}
                  back={back}
                  onTake={toggle}
                />
              )}
              <div ref={goersRef} aria-hidden>
                {!load && (
                  <span
                    key={turn}
                    className="absolute left-0 top-0 will-change-transform"
                    style={{ transform: move(goers[0]!) }}
                  >
                    <span className="hide-pops block">
                      <Goer
                        who={task.who}
                        walks={phase === 'walk' && !still}
                        sings={phase === 'drinks'}
                        x={0}
                        y={0}
                        size={animal}
                      />
                    </span>
                  </span>
                )}
                {load &&
                  taken.map((i, place) => (
                    <span
                      key={`${turn} ${i}`}
                      className={`absolute left-0 top-0 will-change-transform ${picks ? 'bridge-bends' : ''}`}
                      style={{ transform: move(goers[place]!) }}
                    >
                      <span
                        className={`block ${breaks ? 'bridge-falls' : 'world-lay'}`}
                        style={
                          breaks
                            ? falling(layout, {
                                after: FALL.load + place * 70,
                                turn: place % 2 ? 25 : -25,
                              })
                            : undefined
                        }
                      >
                        <Goer
                          who={task.pieces[i]!.who}
                          cart={task.carts}
                          walks={phase === 'walk' && !still}
                          sings={breaks}
                          x={0}
                          y={0}
                          size={animal * 0.86}
                        />
                      </span>
                    </span>
                  ))}
              </div>
              {phase === 'over' && (
                <Splash
                  x={
                    load
                      ? (deck.left + deck.right) / 2
                      : trough
                        ? layout.trough.x + 200 * layout.trough.size
                        : Math.min(deck.right, screen.width - 40)
                  }
                  y={shore.edge - 24}
                  size={load ? 1.5 : 1}
                  after={splashAfter(task)}
                />
              )}
              <BridgePiece name="shore" {...shore} />
              <BridgePiece name="sign" {...sign} />
              <p
                key={`sign ${turn}`}
                data-testid="bridge-sign"
                {...markAsked}
                className="hide-pops pointer-events-none absolute -translate-x-1/2 -translate-y-1/2 whitespace-nowrap px-[0.35em] py-[0.25em] text-center font-bold leading-none text-ink"
                style={{
                  left: sign.x,
                  top: sign.y - 31 * sign.size,
                  fontSize: Math.min(load ? 30 : 36, 250 / written.length) * sign.size,
                }}
              >
                {load && <span className="mb-[0.1em] block text-[0.7em]">{text.upTo}</span>}
                {written}
              </p>
              {task.pieces.map((piece, i) =>
                gone.includes(i) ? null : (
                  <Pick
                    key={i}
                    kind={kind}
                    piece={piece}
                    cell={cells[i]!}
                    text={write(piece.mark)}
                    label={[load && nameOf(task.pieces[i]!.who), speak(piece.mark)]
                      .filter(Boolean)
                      .join(', ')}
                    taken={taken.includes(i)}
                    off={!picks}
                    first={picks && i === toShow}
                    nudge={trough && i === back}
                    shore={shore.edge}
                    onPick={() => toggle(i)}
                  />
                ),
              )}
              {load && phase !== 'done' && (
                <SignButton
                  sign="play"
                  label={formatText(text.go)}
                  data-testid="bridge-go"
                  disabled={!picks || taken.length === 0}
                  onClick={go}
                  className="world-go absolute z-50"
                  style={button}
                />
              )}
            </HandOver>
          );
        }}
      </WorldFrame>
    </div>
  );
};

/** What to do or what happened, and a smaller line under it. */
function saying(
  task: BridgeTask,
  { phase, turn, gone, hinted }: Play,
  text: ReturnType<typeof useTranslation>['games']['unit_conversion'],
): string[] {
  if (task.kind === 'load') {
    switch (phase) {
      case 'over':
        return [text.tooHeavy];
      case 'left':
        return [text.leftBehind];
      case 'done':
        return [text.allOver];
      default: {
        const first = gone.length === 0;
        const ask = first ? text.herd : text.herdRest;
        if (hinted && phase === 'pick') return [ask, text.holdsMore];
        return first ? [ask, text.herdHow] : [ask];
      }
    }
  }
  const trough = task.kind === 'trough';
  if (phase === 'over') return [trough ? text.ranOver : text.tooLong];
  if (phase !== 'pick') return [trough ? text.full : text.fits];
  const ask = text[task.kind];
  if (hinted) return [ask, text.missing];
  if (turn === 0) return [ask, text.gapHow];
  return [ask];
}

/** The laid logs, each of which a tap takes back; the last one falls when it was too long. */
const Logs: React.FC<{
  layout: BridgeLayout;
  logs: ReturnType<typeof layLogs>;
  sinks: boolean;
  off: boolean;
  /** The one a child who has stopped is shown to take back. */
  back: number | undefined;
  onTake: (i: number) => void;
}> = ({ layout, logs, sinks, off, back, onTake }) => {
  const { deck } = layout;
  return logs.map(({ i, x, width, text, row, name }, place) => (
    <div
      key={i}
      className={sinks && place === logs.length - 1 ? 'bridge-falls' : 'world-lay'}
      style={{
        ...falling(layout, { after: sinks ? FALL.log : 0, turn: 7 }),
        transformOrigin: `${x + width / 2}px ${layout.deck.y}px`,
      }}
    >
      <Beam x={x} y={deck.y} width={width} thick={deck.thick} />
      <span
        aria-hidden
        className="absolute -translate-x-1/2 whitespace-nowrap rounded-lg bg-white px-1.5 text-base font-bold leading-snug text-ink"
        style={{ left: name, top: deck.y + deck.thick + 6 + row * 26 }}
      >
        {text}
      </span>
      {/* The log's own button on the shore does the same for who plays by keys. */}
      <button
        type="button"
        tabIndex={-1}
        aria-hidden
        data-testid="bridge-log"
        {...markNudge(i === back)}
        disabled={off}
        onClick={() => onTake(i)}
        className="absolute"
        style={{ left: x, width, top: deck.y - 8, height: deck.thick + 40 }}
      />
    </div>
  ));
};
