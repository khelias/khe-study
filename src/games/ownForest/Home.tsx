/** The forest where three ask for help at a time, others pass by, and the book is at the foot. */
import React, { useContext, useEffect, useMemo, useRef, useState } from 'react';
import { BookOpen, Moon, Sun } from 'lucide-react';
import { markAsked, markFirst, markNudge, useFirstMove } from '../../components/markFirst';
import { FlatPiece } from '../../components/world/FlatPiece';
import { playMoment, playRecording, playSound } from '../../engine/audio';
import {
  seasonOf,
  YEAR,
  type Forest,
  type ForestAnimal,
  type Need,
  type Season,
} from '../../engine/ownForest';
import { createRng, shuffle } from '../../engine/rng';
import { useTranslation } from '../../i18n/useTranslation';
import { useVoices, voiceUrl } from '../../components/animals/voices';
import { noteOut } from './calls';
import { aboutIn, CAST, member, type Haunt, type Member } from './cast';
import { RngContext } from './Help';
import { layForest, onGround, PROMPT, THING_AT } from './layout';
import { allHelped, countOf, hasPart } from './needs';
import { HIDES } from './night';
import { Book } from './Page';
import { allUrls, look, lookYoung, piece, thingDrawing, useLoaded } from './pictures';
import { Ground, NameTag, Stage, Walker, type Size } from './Stage';
import { TaskCard, Wish, WISHED } from './TaskCard';
import { fetchPictures } from '../../components/world/pictureSet';
import { allThings } from './things';
import { about, factOf, nameOf, taskTitle } from './words';

/** Those who only pass by, besides the three who ask. */
const VISITORS = 7;
/** Where the three stand, on the grass's width and depth. */
const ASKERS: readonly (readonly [number, number])[] = [
  [0.2, 0.62],
  [0.5, 0.36],
  [0.8, 0.72],
];
/** Open places on the grass for the others. */
const OPEN: readonly (readonly [number, number])[] = [
  [0.24, 0.24],
  [0.5, 0.2],
  [0.55, 0.42],
  [0.76, 0.5],
  [0.27, 0.56],
  [0.44, 0.68],
  [0.16, 0.76],
  [0.76, 0.86],
  [0.42, 0.94],
  [0.9, 0.64],
];

const ALL = CAST.map(({ id }) => id);
const NOBODY: readonly string[] = [];

export const Home: React.FC<{
  forest: Forest;
  soundEnabled: boolean;
  /** The round has ended and its end is on its way, so nothing new begins. */
  locked: boolean;
  onMeet: (id: ForestAnimal) => void;
  onBegin: (need: Need) => void;
  onMoveOn: () => void;
}> = ({ forest, soundEnabled, locked, onMeet, onBegin, onMoveOn }) => {
  const text = useTranslation().games.own_forest;
  const showsHand = useFirstMove();
  const rng = useContext(RngContext);
  const step = forest.step ?? 0;
  const { month, dark } = YEAR[step]!;
  const season = seasonOf(month);
  const [book, setBook] = useState(false);
  const [task, setTask] = useState<Need | null>(null);
  const [open, setOpen] = useState<ForestAnimal | null>(null);
  const hush = useRef<() => void>(() => undefined);
  useEffect(() => () => hush.current(), []);
  const [seed] = useState(() => Math.floor(rng() * 2 ** 31));
  const [seen] = useState({ met: forest.met, last: forest.last });
  // Those just helped stay on; then come those who were never met, and the rest by chance.
  const others = useMemo(() => {
    const chance = createRng(seed + step);
    const all = shuffle(aboutIn(month, dark), chance).filter(
      ({ id }) => !forest.needs.some((one) => one.id === id),
    );
    const order = [
      ...all.filter(({ id }) => seen.last.slice(0, 3).some((one) => one.id === id)),
      ...all.filter(({ id }) => !seen.met.includes(id)).slice(0, 3),
      ...all,
    ];
    const hides = (haunt: Haunt) =>
      shuffle(
        HIDES.filter((one) => one.haunt === haunt),
        chance,
      );
    const [trees, water] = [hides('tree'), hides('water')];
    const grass = shuffle(
      OPEN.filter(([x, y]) => ASKERS.every(([u, v]) => Math.hypot(x - u, (y - v) * 0.8) > 0.17)),
      chance,
    );
    const taken = new Set<string>();
    return order.flatMap((who) => {
      if (taken.size >= VISITORS || taken.has(who.id)) return [];
      const place =
        who.haunt === 'tree' ? trees.pop() : who.haunt === 'water' ? water.pop() : grass.pop();
      if (!place) return [];
      taken.add(who.id);
      return [{ who, place }];
    });
  }, [seed, step, month, dark, forest.needs, seen]);

  const ready = useLoaded(
    () => [
      ...(['oldtree-hollow', 'pond-lodge'] as const).map((shape) => thingDrawing(shape, season)),
      ...forest.needs.map(({ id }) => look(id, season)),
      ...forest.needs.flatMap(({ id, kind }) => (kind === 'young' ? [lookYoung(id)] : [])),
      ...others.flatMap(({ who: { id, walks, haunt } }) => [
        look(id, season),
        ...(walks && haunt === 'ground'
          ? [look(id, season, 'left'), look(id, season, 'right')]
          : []),
      ]),
      look('mouse', season),
      ...Object.values(WISHED).map(piece),
      piece('sprout'),
    ],
    [season],
  );
  // The rest comes behind them, so a deploy under an open app takes nothing away (`sw.ts`).
  useEffect(() => {
    if (ready) fetchPictures(allUrls(ALL));
  }, [ready]);
  useVoices(ready ? ALL : NOBODY);

  const { won, all } = countOf(forest);
  const isFirst = Object.keys(forest.helps).length === 0;
  const done = allHelped(forest);
  const next = YEAR[(step + 1) % YEAR.length]!;
  const comes = next.dark ? text.dusk : text.comes[seasonOf(next.month)];
  const covered = task !== null || book;
  const helpedNow = open && forest.needs.find(({ id, done: is }) => id === open && is);
  const told = open && (hasPart(forest, open, 'fact') || helpedNow);
  return (
    <div
      data-testid="world-stage"
      data-ready={ready}
      // A card or the book takes the whole screen, the game's bar too.
      className={`absolute inset-0 isolate ${covered ? 'z-30' : ''}`}
    >
      <Stage className="deed-forest">
        {(size) =>
          ready && (
            <Scene
              key={step}
              size={size}
              season={season}
              night={dark}
              forest={forest}
              others={others}
              open={open}
              needs={isFirst ? forest.needs.slice(0, 1) : forest.needs}
              first={showsHand && isFirst && !covered}
              nudges={!covered && !locked}
              onAsk={(need) => {
                if (locked) return;
                hush.current();
                setOpen(null);
                setTask(need);
                playSound('hop', soundEnabled);
              }}
              onTap={(id) => {
                setOpen(id);
                onMeet(id);
                // One whose voice has been won calls with its own.
                hush.current();
                if (hasPart(forest, id, 'voice'))
                  hush.current = playRecording(voiceUrl(id), soundEnabled);
                else noteOut(id, soundEnabled);
              }}
            />
          )
        }
      </Stage>
      <div className="deed-top deed-top-under" style={{ zIndex: 5000 }}>
        <div className="deed-prompt" role="status" data-testid="world-prompt" {...markAsked}>
          <div>
            {open ? (
              <>
                <p>{about(text.thisIs, open)}</p>
                {told && <p className="deed-more">{factOf(open)}</p>}
              </>
            ) : done ? (
              <p>{text.helpedAll}</p>
            ) : (
              <>
                <p>{isFirst ? text.needHelp : text.whom}</p>
                {isFirst && <p className="deed-more">{text.whatFor}</p>}
              </>
            )}
          </div>
        </div>
      </div>
      <div className="deed-foot">
        <button
          type="button"
          className="ui-card deed-shelf"
          data-testid="deed-book"
          data-won={won}
          onClick={() => setBook(true)}
        >
          <BookOpen size={32} strokeWidth={2.4} aria-hidden />
          <span>
            <b>{text.book.title}</b>
            <i>
              <u key={won} style={{ width: `${Math.max(won ? 4 : 0, (won / all) * 100)}%` }} />
            </i>
          </span>
        </button>
        {done && (
          <button
            type="button"
            className="ui-btn deed-on"
            data-testid="deed-on"
            disabled={locked}
            {...markNudge(!covered && !locked)}
            onClick={() => {
              setOpen(null);
              onMoveOn();
              playMoment('star', soundEnabled);
            }}
          >
            {next.dark ? (
              <Moon size={28} strokeWidth={2.6} aria-hidden />
            ) : (
              <Sun size={28} strokeWidth={2.6} aria-hidden />
            )}
            {comes}
          </button>
        )}
      </div>
      {task && (
        <TaskCard
          need={task}
          forest={forest}
          season={season}
          onClose={() => setTask(null)}
          onBegin={() => onBegin(task)}
        />
      )}
      {book && <Book forest={forest} season={season} onClose={() => setBook(false)} />}
    </div>
  );
};
type Others = readonly {
  who: Member;
  place: (typeof HIDES)[number] | (typeof OPEN)[number];
}[];

const Scene: React.FC<{
  size: Size;
  season: Season;
  night: boolean;
  forest: Forest;
  others: Others;
  open: ForestAnimal | null;
  needs: readonly Need[];
  /** The hand shows the first bubble of all. */
  first: boolean;
  /** One who has stopped is shown where to go on. */
  nudges: boolean;
  onAsk: (need: Need) => void;
  onTap: (id: ForestAnimal) => void;
}> = ({ size, season, night, forest, others, open, needs, first, nudges, onAsk, onTap }) => {
  const layout = useMemo(() => layForest(size, size.bar), [size]);
  const { unit } = layout;
  /** Those that walk go to and fro. */
  const [strays, setStrays] = useState<Record<string, number>>({});
  useEffect(() => {
    const walkers = others.filter(({ who }) => who.walks && who.haunt === 'ground');
    if (walkers.length === 0) return;
    const timer = setInterval(() => {
      const { id } = walkers[Math.floor(Math.random() * walkers.length)]!.who;
      setStrays((all) => ({ ...all, [id]: all[id] ? 0 : Math.random() < 0.5 ? -46 : 46 }));
    }, 1900);
    return () => clearInterval(timer);
  }, [others]);
  return (
    <div
      className="deed-dawns absolute inset-0 isolate"
      data-testid="deed-forest"
      data-night={night}
    >
      <Ground
        layout={layout}
        season={season}
        things={allThings(layout, {
          oldtree: 'oldtree-hollow',
          ...(forest.lodge && { pond: 'pond-lodge' as const }),
        })}
      />
      {Array.from({ length: forest.oaks }, (_, i) => {
        const { x, y, scale } = onGround(layout, [
          0.06 + ((i * 0.317) % 0.88),
          0.14 + ((i * 0.23) % 0.8),
        ]);
        return (
          <span key={i} className="absolute left-0 top-0" style={{ zIndex: Math.round(y) }}>
            <FlatPiece {...piece('sprout')} x={x} y={y} size={unit * scale * 0.9} />
          </span>
        );
      })}
      {others.map(({ who, place }) => {
        const isOpen = 'length' in place;
        const spot = isOpen ? onGround(layout, place) : onGround(layout, THING_AT[place.by]);
        const scale = unit * spot.scale;
        const x = spot.x + (isOpen ? (strays[who.id] ?? 0) : place.dx) * scale;
        const y = spot.y - (isOpen ? 0 : place.up) * scale;
        const tall = Math.max(46, 92 * who.size * unit);
        return (
          <Walker
            key={who.id}
            id={who.id}
            season={season}
            x={x}
            y={y}
            size={scale * who.size}
            z={Math.round(spot.y) + 2}
            pace={60}
            act={open === who.id ? 'sing' : 'idle'}
          >
            <button
              type="button"
              data-testid="deed-animal"
              aria-label={nameOf(who.id)}
              className="absolute rounded-full"
              style={{ left: -tall / 2, top: -tall * 0.9, width: tall, height: tall }}
              onClick={() => onTap(who.id)}
            />
            {open === who.id && <NameTag name={nameOf(who.id)} up={tall + 26} />}
          </Walker>
        );
      })}
      {night && <div aria-hidden className="forest-night" />}
      {needs.map((need) => {
        const isNext = need === needs.find(({ done }) => !done);
        const who = member(need.id);
        const spot = onGround(layout, ASKERS[forest.needs.indexOf(need)]!);
        const scale = unit * spot.scale * who.size;
        const tall = Math.max(52, 104 * scale);
        // One that flies is drawn off the ground.
        const y = spot.y - (who.id === 'bat' ? 40 * unit : 0);
        // The bubble is over its head, but never under the question.
        const up = need.done ? tall * 1.1 : Math.min(tall * 1.1 + 74, y - size.bar - PROMPT);
        const tap = () => (need.done ? onTap(who.id) : onAsk(need));
        return (
          <Walker
            key={who.id}
            id={who.id}
            season={season}
            x={spot.x}
            y={y}
            size={scale}
            z={3600 + Math.round(spot.y)}
            act={need.done ? 'sing' : 'idle'}
          >
            <button
              type="button"
              data-testid={need.done ? 'deed-helped' : 'deed-asks'}
              data-kind={need.kind}
              data-who={who.id}
              aria-label={need.done ? nameOf(who.id) : taskTitle(need)}
              className="absolute rounded-full"
              style={{
                left: -tall * 0.6,
                top: -up,
                width: tall * 1.2,
                height: up + tall * 0.05,
              }}
              onClick={tap}
            >
              {!need.done && (
                <span
                  className="deed-bubble"
                  {...markFirst(first && isNext)}
                  {...markNudge(nudges && isNext)}
                >
                  <Wish need={need} season={season} size={50} />
                </span>
              )}
            </button>
            {open === who.id && <NameTag name={nameOf(who.id)} up={tall + 26} />}
          </Walker>
        );
      })}
    </div>
  );
};
