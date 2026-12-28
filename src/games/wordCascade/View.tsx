/**
 * Sõnakosk (ADR 0008): leaves with letters fall from the oak, and a squirrel that runs after the
 * child's finger catches in its basket the letters of the pictured word, in their order.
 */
import React, { useRef } from 'react';
import { Leaves } from '../../components/animals/Leaves';
import { Magpie } from '../../components/animals/Magpie';
import { markAsked, markFirst, useFirstMove } from '../../components/markFirst';
import { Clearing } from '../../components/oak/Clearing';
import { Piece } from '../../components/oak/Piece';
import { Picture } from '../../components/pictures/Picture';
import { PaidHintButtons } from '../../components/shared';
import { FlatPiece } from '../../components/world/FlatPiece';
import { HandOver } from '../../components/world/HandOver';
import { WorldFrame } from '../../components/world/WorldFrame';
import {
  hidesLength,
  isBackwards,
  leafX,
  levelOf,
  lettersIn,
  MOUTH,
  nextLetter,
  sameLetter,
  seesNext,
  seesWord,
  showsWord,
  swingAt,
  type Fall,
  type Leaf,
} from '../../engine/leafFall';
import { useMediaQuery } from '../../hooks/useMediaQuery';
import { useProfileText } from '../../hooks/useProfileText';
import { useTranslation } from '../../i18n/useTranslation';
import type { WordCascadeProblem } from '../../types/game';
import { GAME_CONFIG } from '../data';
import type { GameViewProps } from '../registry';
import { layFall, type FallLayout } from './layout';
import { FALL_PICTURES, LEAVES, pieceBox, pieceUrl, type FallPiece } from './pictures';
import { useFall, type Note } from './useFall';

/** The squirrel's own size, at which its basket is as high as the engine's MOUTH. */
const SQUIRREL = 1.2;
const FEET = 6;
/** On a phone on its side the word stands beside the prompt; as `isLow`, with the bar. */
const LOW_SCREEN = 520;
/** Leaves that missed the basket fade on their way to the grass. */
const FADES = 74;
/** The lit way of the leaf that the hand shows to a new player. */
const LANE = 96;

const Thing: React.FC<{
  name: FallPiece;
  size?: number;
  act?: 'idle' | 'sing';
  className?: string;
}> = ({ name, ...more }) => (
  <FlatPiece url={pieceUrl(name)} box={pieceBox(name)} x={0} y={0} {...more} />
);

/** Moves everything that is on its way to where it is by now. */
function paintFall(root: HTMLElement, world: Fall, level: number, still: boolean): void {
  const mouth = world.field.height - MOUTH;
  const lean = still ? 0 : swingAt(level);
  const leaves = new Map(world.leaves.map((leaf) => [String(leaf.id), leaf]));
  root.querySelectorAll<HTMLElement>('[data-leaf]').forEach((one) => {
    const leaf = leaves.get(one.dataset.leaf ?? '');
    if (!leaf) return;
    const turn = lean * Math.sin(world.time * 1.7 + leaf.id * 2.1);
    one.style.transform = `translate(${leafX(level, world, leaf)}px, ${leaf.y}px) rotate(${turn}deg)`;
    one.style.opacity = String(Math.min(1, Math.max(0, 1 - (leaf.y - mouth - 14) / FADES)));
  });
  const squirrel = root.querySelector<HTMLElement>('[data-squirrel]');
  if (squirrel) {
    squirrel.style.transform = `translate(${world.x}px, ${world.field.height - FEET}px)`;
  }
  const bird = root.querySelector<HTMLElement>('[data-bird]');
  if (bird && world.bird) {
    const { x, y, way } = world.bird;
    bird.style.transform = `translate(${x}px, ${y - 24}px) scale(${way * 0.8}, 0.8)`;
  }
}

interface WordCascadeViewProps extends Omit<GameViewProps, 'problem'> {
  problem: WordCascadeProblem;
  stars?: number;
  spendStars?: (count: number) => boolean;
}

export const WordCascadeView: React.FC<WordCascadeViewProps> = ({
  problem,
  onAnswer,
  soundEnabled,
  gameType = '',
  stars = 0,
  spendStars,
  paused = false,
}) => {
  const { words } = problem;
  const t = useTranslation();
  const { formatText } = useProfileText();
  const text = t.gameScreen.wordCascade;
  const ready = FALL_PICTURES.useReady();
  const still = useMediaQuery('(prefers-reduced-motion: reduce)');
  const byMouse = useMediaQuery('(hover: hover) and (pointer: fine)');
  const low = useMediaQuery(`(max-height: ${LOW_SCREEN}px) and (orientation: landscape)`);
  const toShow = useFirstMove();
  const hints = GAME_CONFIG[gameType]?.paidHints ?? [];

  const layoutRef = useRef<FallLayout | null>(null);
  const rootRef = useRef<HTMLDivElement>(null);
  const paint = (world: Fall) => {
    if (rootRef.current) paintFall(rootRef.current, world, levelOf(problem, world), still);
  };
  const { shown, meet, lead, worldRef, tellNext } = useFall(
    problem,
    { ready, paused, soundEnabled, onAnswer },
    paint,
  );
  const laid = () => {
    if (layoutRef.current) meet(layoutRef.current.field);
    if (worldRef.current) paint(worldRef.current);
  };

  const world = shown?.world;
  const { word, emoji } = words[world?.word ?? 0]!;
  const needed = world && nextLetter(problem, world);
  const line = world ? formatText(sayingOf(problem, world, shown.note, text)) : '';
  /** How to move the squirrel, until the child has. */
  const how =
    !world || !world.led || (!shown.started && world.rest <= 0)
      ? formatText(byMouse ? text.byMouse : text.byFinger)
      : null;
  // The hand takes the squirrel under a leaf the word needs, to where it will come down. Who leads it
  // already is not stopped by a hand.
  const comes =
    toShow && !world?.led && needed !== undefined
      ? world?.leaves.find(
          ({ letter, y }) => y < world.field.height * 0.6 && sameLetter(letter, needed),
        )
      : undefined;
  const wordSeen = world && (world.rest > 0 || seesWord(problem, world));
  const buyHint = () => {
    const cost = hints[0]?.cost;
    if (cost) tellNext(() => spendStars?.(cost) ?? false);
  };

  return (
    <div className="absolute inset-0 isolate">
      <WorldFrame
        taskKey={`${problem.uid} ${world?.word ?? 0}`}
        ready={ready}
        status={[wordSeen && `${word}.`, line, how].filter(Boolean).join(' ')}
        taskFoot={(room) => (low ? undefined : layFall(room, room).at.y - room.top)}
        prompt={
          low && world ? (
            <div className="flex items-center gap-3">
              <Word problem={problem} world={world} emoji={emoji} seen={wordSeen!} beside />
              {/* On the smallest phones the word needs all the room there is. */}
              <p className="max-w-48 max-[700px]:sr-only text-balance text-left font-bold leading-tight text-ink">
                {line}
                {how && <span className="world-prompt-sub block">{how}</span>}
              </p>
            </div>
          ) : (
            <>
              <p className="text-balance font-bold leading-tight text-ink">{line}</p>
              {how && <p className="world-prompt-sub text-balance">{how}</p>}
            </>
          )
        }
        hint={
          <PaidHintButtons
            hints={hints}
            stars={stars}
            isOff={() => !world || needed === undefined || seesNext(problem, world) || wordSeen!}
            onHintClick={buyHint}
            placement="inline"
          />
        }
      >
        {(screen, safe) => {
          const layout = layFall(screen, safe);
          const { size, at, field } = layout;
          const leadTo = (event: React.PointerEvent) => {
            const box = event.currentTarget.getBoundingClientRect();
            lead({ to: (event.clientX - box.left - at.x) / size });
          };
          return (
            <HandOver layout={layout} layoutRef={layoutRef} paint={laid}>
              <div
                data-testid="fall-field"
                className="absolute inset-0 isolate touch-none select-none overflow-clip"
                onPointerDown={leadTo}
                onPointerMove={(event) =>
                  (event.pointerType === 'mouse'
                    ? shown?.started && worldRef.current?.led
                    : event.buttons > 0) && leadTo(event)
                }
              >
                <Clearing {...layout.clearing} />
                <Piece name="trunk" {...layout.trunk} size={layout.trunk.scale} />
                {world && (
                  <div
                    ref={rootRef}
                    className="absolute left-0 top-0"
                    style={{ transform: `translate(${at.x}px, ${at.y}px) scale(${size})` }}
                  >
                    {world.leaves.map((leaf) => (
                      <FallingLeaf
                        key={leaf.id}
                        leaf={leaf}
                        fits={needed !== undefined && sameLetter(leaf.letter, needed)}
                        told={world.told}
                      />
                    ))}
                    {comes && (
                      <>
                        <span
                          {...markFirst(true, 'to')}
                          className="absolute h-px w-px"
                          style={{ left: comes.lane, top: field.height - 50 }}
                        />
                        <span
                          {...markAsked}
                          className="absolute top-0 -translate-x-1/2"
                          style={{ left: comes.lane, width: LANE, height: field.height - 50 }}
                        />
                      </>
                    )}
                    <div
                      data-squirrel
                      data-testid="fall-squirrel"
                      className="absolute left-0 top-0"
                    >
                      <span {...markFirst(!!comes)} className="absolute -top-11 h-px w-px" />
                      <div
                        key={`caught ${shown.caught}`}
                        className={shown.caught ? 'world-hop' : ''}
                      >
                        <Squirrel world={world} />
                      </div>
                    </div>
                    {world.rest > 0 && <Leaves x={world.x} y={field.height - MOUTH} size={1.1} />}
                    {world.bird && (
                      <div data-bird aria-hidden className="absolute left-0 top-0 z-10">
                        <Magpie size={1} />
                        {world.bird.has && (
                          <div
                            className="absolute left-0 top-10 scale-75"
                            style={{ transform: `scaleX(${world.bird.way})` }}
                          >
                            <LeafWithLetter leaf={world.bird.has} />
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                )}
                <Piece name="leaves" {...layout.crown} size={layout.crown.scale} />
                {world && !low && (
                  <div
                    className="pointer-events-none absolute flex justify-center"
                    style={{ top: layout.word.top, left: safe.left, width: safe.width }}
                  >
                    <div {...markAsked} className="world-say rounded-lg px-2 py-1">
                      <Word
                        problem={problem}
                        world={world}
                        emoji={emoji}
                        seen={wordSeen!}
                        large={layout.word.large}
                      />
                    </div>
                  </div>
                )}
              </div>
            </HandOver>
          );
        }}
      </WorldFrame>
    </div>
  );
};

const LeafWithLetter: React.FC<{ leaf: Leaf }> = ({ leaf }) => (
  <>
    <Thing name={LEAVES[leaf.tint] ?? 'leaf-gold'} />
    <span className="fall-letter">{leaf.letter}</span>
  </>
);

const FallingLeaf: React.FC<{ leaf: Leaf; fits: boolean; told: boolean }> = ({
  leaf,
  fits,
  told,
}) => (
  <div
    data-leaf={leaf.id}
    data-testid={leaf.letter ? 'fall-leaf' : 'fall-chestnut'}
    data-qa-correct={fits}
    aria-hidden
    className={`absolute left-0 top-0 ${fits && told ? 'fall-told' : ''}`}
  >
    {leaf.letter ? <LeafWithLetter leaf={leaf} /> : <Thing name="chestnut" />}
  </div>
);

const Squirrel: React.FC<{ world: Fall }> = ({ world }) => {
  const name: FallPiece =
    world.stun > 0
      ? 'catcher-oops'
      : Math.abs(world.speed) > 40 && world.rest <= 0
        ? world.way > 0
          ? 'catcher-walk-right'
          : 'catcher-walk'
        : 'catcher';
  return <Thing name={name} size={SQUIRREL} act={world.rest > 0 ? 'sing' : 'idle'} />;
};

/** The picture and a place for every letter of its name. */
const Word: React.FC<{
  problem: WordCascadeProblem;
  world: Fall;
  emoji: string;
  seen: boolean;
  /** On a low screen the prompt stands beside it. */
  beside?: boolean;
  large?: number;
}> = ({ problem, world, emoji, seen, beside = false, large = 1 }) => {
  const names = useTranslation().gameScreen.wordCascade;
  const level = levelOf(problem, world);
  const letters = lettersIn(problem, world);
  const all = Array.from(problem.words[world.word]!.word);
  const order = all.map((_, i) => i).filter((i) => letters[i] === null);
  const next = isBackwards(level, world.word) ? order[order.length - 1] : order[0];
  // Not told how many letters there are, the child sees the caught ones and one more place.
  const places = all
    .map((_, i) => i)
    .filter((i) => !hidesLength(level) || seen || letters[i] !== null || i === next);
  // A place is 1.35 times its letter wide; all of them, the picture and the gaps fit the row.
  const room = beside
    ? 'var(--fall-row)'
    : `min(100vw, 640px * ${large}) - ${Math.round(110 * large)}px`;
  const letterSize = `min(${beside ? 34 : Math.round(44 * large)}px, calc(((${room}) / ${all.length} - 4px) / 1.35))`;
  return (
    <div
      key={world.word}
      data-testid="fall-word"
      className={`flex items-center gap-1 ${world.rest > 0 ? 'fall-done' : ''}`}
    >
      <span data-testid="word-cascade-emoji" className="mr-1 flex">
        <Picture of={emoji} size={beside ? 50 : 72 * large} />
      </span>
      {places.map((i) => {
        const letter = letters[i];
        const faint = letter === null && (seen || (i === next && seesNext(problem, world)));
        return (
          <span
            key={i}
            data-testid="fall-place"
            data-there={letter !== null}
            aria-label={letter ?? names.place.replace('{n}', String(i + 1))}
            role="img"
            className={`fall-place ${letter !== null ? 'fall-there' : i === next ? 'fall-next' : ''}`}
            style={{ fontSize: letterSize }}
          >
            {letter ?? (faint ? all[i] : '')}
          </span>
        );
      })}
    </div>
  );
};

/** What to do, or what just happened. */
function sayingOf(
  problem: WordCascadeProblem,
  world: Fall,
  note: Note | null,
  text: ReturnType<typeof useTranslation>['gameScreen']['wordCascade'],
): string {
  const { words } = problem;
  const level = levelOf(problem, world);
  if (world.rest > 0) return text.done.replace('{word}', words[world.word]!.word);
  if (note?.what === 'wrong') return text.wrong.replace('{letter}', note.letter);
  if (note?.what === 'prick') return text.prick;
  if (note?.what === 'steal') return text.steal;
  if (world.look > 0 && showsWord(level) === 'first') return text.look;
  if (isBackwards(level, world.word)) return text.backwards;
  const next = nextLetter(problem, world);
  if (next && seesWord(problem, world)) return text.catch.replace('{letter}', next);
  return showsWord(level) === 'never' ? text.byPicture : text.inOrder;
}
