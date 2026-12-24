/**
 * Peitus in the lit world (ADR 0008): a sentence says where an animal hides, and the child looks in
 * that heap of leaves; then the fox says where it will look, and the child hides the squirrel elsewhere.
 */
import React, { useEffect, useRef } from 'react';
import { Animal } from '../../components/animals/Animal';
import { markFirst, useFirstMove } from '../../components/markFirst';
import { Leaves } from '../../components/animals/Leaves';
import { OnClearing } from '../../components/oak/Clearing';
import { Piece } from '../../components/oak/Piece';
import { Thing } from '../../components/pictures/Thing';
import { PaidHintButtons } from '../../components/shared';
import { FlatPiece } from '../../components/world/FlatPiece';
import { WorldFrame } from '../../components/world/WorldFrame';
import { animalName } from '../../curriculum/packs/language/spatialSentences';
import { foxWalk, HEAP, isRight, type MeadowThing } from '../../engine/hideAndSeek';
import { useMediaQuery } from '../../hooks/useMediaQuery';
import { useProfileText } from '../../hooks/useProfileText';
import { getLocale } from '../../i18n';
import { useTranslation } from '../../i18n/useTranslation';
import type { SentenceLogicProblem } from '../../types/game';
import { clamp } from '../../utils/clamp';
import { GAME_CONFIG } from '../data';
import type { GameViewProps } from '../registry';
import {
  buttonOf,
  foxAt,
  foxFacing,
  layMeadow,
  leapAt,
  leaperFacing,
  onScreen,
  SIZE,
  spotOf,
  type MeadowLayout,
  type Step,
} from './layout';
import { MEADOW, THING_PICTURES } from './pictures';
import { PlacePicture, Portrait } from './PlacePicture';
import { list, sayClue, sentences, whereIs } from './sayClue';
import { useHideAndSeek } from './useHideAndSeek';

const THINGS = Object.keys(THING_PICTURES) as MeadowThing[];
/** Between one heap stirring and the next, and how long until the first stirs again. */
const STIR = { next: 1.3, again: 10.4 };
/** What the animals did takes more letters than where one is. */
const LONG_SAYING = 60;
/** The pictures of the prompt: one place, one of several, and who to find by the sentence. */
const PICTURE = { one: 92, many: 58, who: 44 };
/** Over everything that stands on the meadow. */
const OVER = 2000;

const step = ({ x, y, scale }: Step) => `translate(${x}px, ${y}px) scale(${scale})`;

interface SentenceLogicViewProps extends Omit<GameViewProps, 'problem'> {
  problem: SentenceLogicProblem;
  stars?: number;
  spendStars?: (count: number) => boolean;
}

export const SentenceLogicView: React.FC<SentenceLogicViewProps> = ({
  problem,
  onAnswer,
  soundEnabled,
  stars = 0,
  spendStars,
  paused = false,
}) => {
  const t = useTranslation();
  const first = useFirstMove();
  const locale = getLocale();
  const { formatText } = useProfileText();
  const text = t.games.sentence_logic;
  const ready = MEADOW.useReady();
  const hints = GAME_CONFIG.sentence_logic?.paidHints ?? [];

  /** Whoever asks for less motion sees the squirrel and the fox only where they stop. */
  const still = useMediaQuery('(prefers-reduced-motion: reduce)');
  const pathOf = (path: readonly number[]) => path.map((i) => problem.hide.heaps[i]!);

  const layoutRef = useRef<MeadowLayout | null>(null);
  const squirrelRef = useRef<HTMLDivElement>(null);
  const foxRef = useRef<HTMLDivElement>(null);
  const { play, tap, blow } = useHideAndSeek(
    problem,
    { ready, paused, soundEnabled, onAnswer },
    ({ phase, heap, path }, look, share) => {
      const layout = layoutRef.current;
      const own = heap === null ? undefined : problem.hide.heaps[heap];
      if (!layout || !own) return;
      const part = still ? 1 : share;
      if (phase === 'leap' && squirrelRef.current) {
        squirrelRef.current.style.transform = step(leapAt(layout, spotOf(layout, own), part));
      } else if (phase === 'hunt' && foxRef.current) {
        foxRef.current.style.transform = step(foxAt(layout, pathOf(path), look, part));
      }
    },
  );
  const { phase, hiding, turn, heap: tapped, gone, blown, path, looked, fox } = play;
  const { heaps } = hiding ? problem.hide : problem.seek;
  const looks = problem.hide.looks[turn] ?? [];
  const asks = phase === 'ask' || phase === 'choose';
  const clue = problem.seek.clues[turn];

  const whoIs = (heap: number) => {
    const animal = problem.animals[heap];
    return animal ? animalName(animal, locale) : '';
  };

  /** What to do or what happened, and a smaller line under it. */
  const saying = (): [string, string?] => {
    if (!hiding && clue) {
      return sayClue(clue, problem.seek.heaps, whoIs, text);
    }
    if (phase === 'turn') return [turn === 0 ? text.yourTurn : text.again];
    if (phase === 'safe') return [text.safe];
    if (phase === 'caught') {
      return [text.caught, text.foxLooked.replace('{where}', whereIs(heaps[tapped ?? -1], 'into'))];
    }
    const named = list(
      looks.map((i) => whereIs(heaps[i], 'into')),
      text.and,
    );
    return [
      text.foxLooks.replace('{where}', named),
      phase === 'choose' ? text.hideElsewhere : undefined,
    ];
  };
  const [say = '', more = ''] = saying().map((line) => line && formatText(sentences(line)));
  const told = problem.tells;
  const animal = clue && problem.animals[clue.heap];
  const pictures = () => {
    if (!hiding && clue && animal) {
      return told === 'words' ? (
        <Portrait name={animal} height={PICTURE.who} />
      ) : (
        <PlacePicture place={problem.seek.heaps[clue.heap]!} who={animal} height={PICTURE.one} />
      );
    }
    if (phase === 'turn' || phase === 'safe' || phase === 'caught' || told === 'words') return null;
    return (
      <>
        <Portrait name="fox-right" height={PICTURE.many} />
        <span
          className={`grid gap-2 md:grid-flow-col low:grid-flow-col ${looks.length > 2 ? 'portrait:grid-cols-[repeat(2,auto)] md:portrait:grid-cols-none' : ''}`}
        >
          {looks.map((i) => (
            <span key={i} className="relative w-fit">
              <PlacePicture place={heaps[i]!} who="heap" height={PICTURE.many} />
              <Thing name="magnifier" size={58} className="absolute -bottom-4 -right-4 z-10" />
            </span>
          ))}
        </span>
      </>
    );
  };
  const drawn = pictures();
  const bubble =
    tapped === null
      ? ''
      : phase === 'found'
        ? text.found
        : phase === 'other'
          ? text.other.replace('{who}', whoIs(tapped))
          : '';

  /** A heap whose leaves are off it for now. */
  const open = (i: number) =>
    blown.includes(i) ||
    (i === tapped && ['found', 'other', 'caught', 'safe'].includes(phase)) ||
    path.slice(0, looked).includes(i);

  // The heap a child opened by a key is gone or covered anew, and the focus with it.
  const byKeyRef = useRef(false);
  const areaRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (asks && byKeyRef.current && document.activeElement === document.body) {
      areaRef.current?.querySelector<HTMLElement>('[data-testid="hide-heap"]')?.focus();
    }
  }, [asks]);

  const buyHint = () => {
    const cost = hints[0]?.cost;
    if (cost) blow(() => spendStars?.(cost) ?? false);
  };

  return (
    <div ref={areaRef} className="absolute inset-0 isolate">
      <WorldFrame
        taskKey={problem.uid}
        ready={ready}
        status={[say, more, bubble, blown.length > 0 && text.blown].filter(Boolean).join(' ')}
        prompt={
          <div
            data-testid="hide-prompt"
            className={`flex items-center justify-center gap-2 ${told === 'words' ? '' : 'flex-col low:flex-row'}`}
          >
            {drawn && (
              <div
                aria-hidden
                className={`hide-clue flex items-center justify-center gap-2 ${told === 'words' && say.length > LONG_SAYING ? 'max-[359px]:hidden' : ''}`}
              >
                {drawn}
              </div>
            )}
            {drawn && told === 'picture' ? (
              // The first time the pictures alone do not say that it is the child who hides now.
              hiding && turn === 0 && more && <p className="world-prompt-sub">{more}</p>
            ) : (
              <div>
                <p
                  className={`text-balance ${say.length > LONG_SAYING ? 'world-prompt-long' : ''}`}
                >
                  {say}
                </p>
                {more && <p className="world-prompt-sub text-balance">{more}</p>}
              </div>
            )}
          </div>
        }
        hint={
          <PaidHintButtons
            hints={hints}
            stars={stars}
            isOff={() => !asks || blown.length > 0}
            onHintClick={buyHint}
            placement="inline"
          />
        }
      >
        {(screen, safe) => {
          const layout = layMeadow(screen, safe);
          const { meadow, unit, home } = layout;
          const at = tapped === null ? undefined : heaps[tapped];
          const spot = at && spotOf(layout, at);
          const walks = fox.walks && !still;
          const foxNow = foxAt(layout, pathOf(path), fox.to, walks ? 0 : 1);
          return (
            <OnClearing layout={layout} layoutRef={layoutRef}>
              {THINGS.map((thing) => {
                const { url, box, size } = THING_PICTURES[thing];
                const { x, y } = meadow.things[thing];
                return (
                  <FlatPiece
                    key={thing}
                    url={url}
                    box={box}
                    {...onScreen(layout, { x, y })}
                    size={size * unit}
                    style={{ zIndex: Math.round(y) }}
                  />
                );
              })}
              {heaps.map((heap, i) => {
                if (!hiding && gone.includes(i) && i !== tapped) return null;
                const { x, y, z } = spotOf(layout, heap);
                const key = `${hiding} ${i}`;
                const box = buttonOf({ x, y }, unit);
                return open(i) ? (
                  <span
                    key={key}
                    aria-hidden
                    className="absolute left-0 top-0"
                    style={{ zIndex: z }}
                  >
                    <Leaves x={x} y={y - 20 * unit} size={unit * 0.9} />
                  </span>
                ) : (
                  <button
                    key={key}
                    type="button"
                    data-testid="hide-heap"
                    {...markFirst(first && asks && isRight(problem, hiding, turn, i))}
                    data-qa-correct={
                      import.meta.env.DEV ? isRight(problem, hiding, turn, i) : undefined
                    }
                    aria-label={sentences(whereIs(heap, 'at'))}
                    aria-disabled={!asks}
                    onClick={(event) => {
                      byKeyRef.current = event.detail === 0;
                      tap(i, (named) => foxWalk(meadow, problem.hide.heaps, named, i));
                    }}
                    className="absolute rounded-lg"
                    style={{ ...box, zIndex: z }}
                  >
                    <Heap box={box} x={x} y={y} unit={unit} order={i} />
                  </button>
                );
              })}
              {spot && (phase === 'found' || phase === 'other') && (
                <Animal
                  name={problem.animals[tapped!]!}
                  x={spot.x}
                  y={spot.y}
                  size={SIZE.animal * unit}
                  act="sing"
                  className="hide-pops"
                  style={{ zIndex: spot.z + 60 }}
                />
              )}
              {bubble && spot && (
                <p
                  aria-hidden
                  className="world-say pointer-events-none absolute w-max -translate-x-1/2 -translate-y-full rounded-lg px-3 py-1 text-lg font-bold leading-tight text-ink"
                  style={{
                    left: clamp(spot.x, safe.left + 84, safe.left + safe.width - 84),
                    top: spot.y - HEAP * 1.02 * unit,
                    zIndex: OVER,
                  }}
                >
                  {formatText(bubble)}
                </p>
              )}
              {hiding && (phase === 'turn' || phase === 'choose' || phase === 'leap') && (
                <div
                  ref={squirrelRef}
                  aria-hidden
                  className="absolute left-0 top-0"
                  style={{ transform: step({ ...home, scale: 1 }), zIndex: OVER }}
                >
                  <Piece
                    name={phase === 'leap' && spot ? leaperFacing(home, spot) : 'squirrel-happy'}
                    x={0}
                    y={0}
                    size={SIZE.squirrel * unit}
                  />
                </div>
              )}
              {spot && (phase === 'caught' || phase === 'safe') && (
                <Piece
                  name={phase === 'safe' ? 'squirrel-happy' : 'squirrel-oops'}
                  x={spot.x}
                  y={spot.y}
                  size={SIZE.squirrel * unit}
                  act={phase === 'safe' ? 'sing' : undefined}
                  className={phase === 'safe' ? 'world-hop' : 'hide-pops'}
                  style={{ zIndex: spot.z + 60 }}
                />
              )}
              {['hunt', 'caught', 'safe'].includes(phase) && (
                <div
                  ref={foxRef}
                  data-testid="hide-fox"
                  aria-hidden
                  className="absolute left-0 top-0"
                  style={{
                    transform: step(foxNow),
                    zIndex: OVER,
                  }}
                >
                  <Animal name={foxFacing(foxNow, walks)} x={0} y={0} size={SIZE.animal * unit} />
                </div>
              )}
            </OnClearing>
          );
        }}
      </WorldFrame>
    </div>
  );
};

/** The heap in its button, stirring now and then as if someone breathed in it. */
const Heap: React.FC<{
  box: { left: number; top: number };
  x: number;
  y: number;
  unit: number;
  order: number;
}> = ({ box, x, y, unit, order }) => (
  <Animal
    name="heap"
    x={x - box.left}
    y={y - box.top}
    size={SIZE.heap * unit}
    className="hide-stirs"
    style={{
      animationDuration: `${STIR.again}s`,
      animationDelay: `${((order * 5) % 8) * STIR.next}s`,
    }}
  />
);
