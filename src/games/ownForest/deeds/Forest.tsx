/** Draft: the forest where three ask for help at a time, and the book that each help adds to. */
import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  BookOpen,
  CloudLightning,
  Flashlight,
  Moon,
  Play,
  Sun,
  Utensils,
  Volume2,
  X,
} from 'lucide-react';
import { FlatPiece } from '../../../components/world/FlatPiece';
import { playMoment, playRecording, playSound } from '../../../engine/audio';
import { createRng, shuffle } from '../../../engine/rng';
import { isAnimal, isNight, seasonOf, type Season } from '../../../engine/ownForest';
import { Fitted } from '../Fitted';
import { layForest, onGround, THING_AT } from '../layout';
import { callOut, useForestTime } from '../useOwnForest';
import { Beaver } from './Beaver';
import { voiceUrl } from './calls';
import { aboutIn, CAST, member, type Haunt, type Member } from './cast';
import { Glide } from './Glide';
import { GainContext, SoundContext, type Gain } from './Help';
import { Honey } from './Honey';
import { Hungry } from './Hungry';
import { Hunt } from './Hunt';
import { Jay } from './Jay';
import { Mole } from './Mole';
import { large, nameOf, partName, whose } from './names';
import {
  allHelped,
  brings,
  countOf,
  hasPart,
  helped,
  levelOf,
  movedOn,
  opened,
  readKept,
  YEAR,
  type Kept,
  type Kind,
  type Need,
} from './needs';
import { HIDES } from './night';
import { Book, Trace } from './Page';
import { look, lookYoung, piece, useLoaded } from './pictures';
import { GAITS } from './prints';
import { Riddle } from './Riddle';
import { Search } from './Search';
import { Ground, Hand, NameTag, Stage, Walker, type Size } from './Stage';
import { Storm } from './Storm';
import { allThings } from './things';
import { Trail } from './Trail';
import { Voice } from './Voice';
import { Young } from './Young';
import './deeds.css';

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

const KEY = 'oma-mets-raamat';
const BEFORE = 'oma-mets-draft';
const rngNow = () => createRng(Math.floor(Math.random() * 2 ** 31));
function read(): Kept {
  try {
    return readKept(localStorage.getItem(KEY), localStorage.getItem(BEFORE));
  } catch {
    return readKept(null, null);
  }
}

interface Task {
  title: string;
  text: string;
}
const taskOf = ({ id, kind }: Need): Task => {
  const who = large(nameOf(id));
  const tasks: Record<Kind, Task> = {
    tracks: {
      title: `Kuhu ${nameOf(id)} läks?`,
      text:
        GAITS[id]?.foot !== 'sign'
          ? `Mine ${whose(id)} ${id === 'snail' ? 'jälge' : 'jälgi'} mööda ja leia ta üles.`
          : 'Mine mööda märke, mis ta maha jättis, ja leia ta üles.',
    },
    young: {
      title: `${who} otsib oma last`,
      text: 'Loomapojad on laiali. Vii igaüks oma pere juurde.',
    },
    storm: {
      title: `${who} kardab tormi`,
      text: 'Vii loomad koju, enne kui torm kohale jõuab.',
    },
    hungry: {
      title: `${who} on näljane`,
      text: 'Puuduta seda, mida ta sööb.',
    },
    riddle: {
      title: `${who} küsib mõistatusi`,
      text: 'Loe vihjeid ja puuduta looma, kellest need räägivad.',
    },
    voice: {
      title: `${who} mängib peitust`,
      text: 'Kuula ja arva ära, kelle hääl see on.',
    },
    night: {
      title: `${who} on peidus`,
      text: 'Otsi taskulambiga üles kõik, kes end pimedas peidavad.',
    },
    dam: { title: 'Kobras ehitab tammi', text: 'Aita tal vesi kinni pidada.' },
    acorns: {
      title: 'Pasknäär kogub tõrusid',
      text: 'Peida tõrud ja leia need talvel jälle üles.',
    },
    hunt: { title: 'Rebane jahib hiirt', text: 'Aita tal õigesse kohta hüpata.' },
    glide: { title: 'Lendorav läheb koju', text: 'Aita tal puult puule liuelda.' },
    dig: { title: 'Mutt otsib vihmausse', text: 'Kaeva käike, kuhu ussid sisse kukuvad.' },
    honey: { title: 'Karu maiustab meega', text: 'Söö mett ja ära mesilasi vihasta.' },
  };
  return tasks[kind];
};

export const Forest: React.FC<{
  /** One level for every game, to try it out; else each kind has its own. */
  level?: number;
  soundEnabled?: boolean;
  children?: React.ReactNode;
}> = ({ level, soundEnabled = true, children }) => {
  const time = useForestTime();
  const [kept, setKept] = useState(() => opened(read(), time.month, isNight(time), rngNow()));
  /** What is being played; its level stays as it was when it began, though the help itself raises it. */
  const [playing, setPlaying] = useState<{
    need: Need;
    gain: Gain | null;
    go: number;
    level: number;
    first: boolean;
  } | null>(null);
  /** The go that has been counted already. */
  const counted = useRef(-1);
  useEffect(() => {
    try {
      localStorage.setItem(KEY, JSON.stringify(kept));
    } catch {
      // A browser that keeps nothing forgets the forest.
    }
  }, [kept]);
  const keep = (change: (one: Kept) => Kept) => setKept(change);
  const begin = (need: Need) => {
    const part = brings(kept, need);
    setPlaying((now) => ({
      need,
      gain: part && { id: need.id, part },
      go: (now?.go ?? counted.current) + 1,
      level: level ?? levelOf(kept, need.kind),
      first: (kept.helps[need.kind] ?? 0) === 0,
    }));
  };
  if (!playing)
    return (
      <SoundContext.Provider value={soundEnabled}>
        <Home
          // Each season has its own pictures to wait for.
          key={seasonOf(YEAR[kept.step ?? 0]!.month)}
          kept={kept}
          soundEnabled={soundEnabled}
          onMeet={(id) => keep((one) => ({ ...one, met: [...new Set([...one.met, id])] }))}
          onBegin={begin}
          onMoveOn={() => keep((one) => movedOn(one, rngNow()))}
        >
          {children}
        </Home>
      </SoundContext.Provider>
    );
  const { need, gain, go, first } = playing;
  const { id, kind } = need;
  const step = kept.step ?? 0;
  const common = {
    level: playing.level,
    soundEnabled,
    onAgain: () => begin(need),
    onQuit: () => {
      counted.current = Math.max(counted.current, go);
      setPlaying(null);
    },
    onHelped: (found?: readonly string[]) => {
      if (counted.current >= go) return;
      counted.current = go;
      const fresh = found?.find((one) => !hasPart(kept, one, 'fact'));
      if (fresh && !gain) setPlaying({ ...playing, gain: { id: fresh, part: 'fact' } });
      keep((one) => helped(one, need, found));
    },
  };
  const games: Record<Kind, () => React.ReactNode> = {
    tracks: () => <Trail {...common} id={id} step={step} first={first} />,
    young: () => <Young {...common} id={id} step={step} first={first} />,
    storm: () => <Storm {...common} id={id} step={step} first={first} />,
    hungry: () => <Hungry {...common} id={id} step={step} first={first} />,
    riddle: () => <Riddle {...common} id={id} step={step} first={first} />,
    voice: () => <Voice {...common} id={id} step={step} first={first} />,
    night: () => (
      <Search
        {...common}
        id={id}
        month={YEAR[step]!.month}
        lately={kept.lately}
        onMet={(ids) =>
          keep((one) => ({
            ...one,
            met: [...new Set([...one.met, ...ids])],
            lately: [...new Set([...ids, ...one.lately])].slice(0, 8),
          }))
        }
      />
    ),
    hunt: () => <Hunt {...common} step={step} first={first} />,
    glide: () => <Glide {...common} step={step} first={first} />,
    dig: () => <Mole {...common} step={step} first={first} />,
    honey: () => <Honey {...common} step={step} first={first} />,
    dam: () => <Beaver {...common} onHeld={() => keep((one) => ({ ...one, lodge: true }))} />,
    acorns: () => (
      <Jay
        {...common}
        onGrown={(count) => keep((one) => ({ ...one, oaks: Math.min(12, one.oaks + count) }))}
      />
    ),
  };
  return (
    <SoundContext.Provider value={soundEnabled}>
      <GainContext.Provider key={go} value={gain}>
        {games[kind]()}
      </GainContext.Provider>
    </SoundContext.Provider>
  );
};

const Home: React.FC<{
  kept: Kept;
  soundEnabled: boolean;
  onMeet: (id: string) => void;
  onBegin: (need: Need) => void;
  onMoveOn: () => void;
  children?: React.ReactNode;
}> = ({ kept, soundEnabled, onMeet, onBegin, onMoveOn, children }) => {
  const step = kept.step ?? 0;
  const { month, dark } = YEAR[step]!;
  const season = seasonOf(month);
  const ready = useLoaded(
    `forest ${season}`,
    () => [
      ...CAST.flatMap(({ id, walks }) => [
        look(id, season),
        ...(walks ? [look(id, season, 'left'), look(id, season, 'right')] : []),
      ]),
      piece('sprout'),
      piece('acorn'),
      piece('glider'),
      piece('food-worm'),
      piece('food-honey'),
      piece('dam-2'),
    ],
    [season],
  );
  const [book, setBook] = useState(false);
  const [task, setTask] = useState<Need | null>(null);
  const [open, setOpen] = useState<string | null>(null);
  const hush = useRef<() => void>(() => undefined);
  useEffect(() => () => hush.current(), []);
  const [seed] = useState(() => Math.floor(Math.random() * 2 ** 31));
  const [seen] = useState({ met: kept.met, last: kept.last });
  // Those just helped stay on; then come those who were never met, and the rest by chance.
  const about = useMemo(() => {
    const rng = createRng(seed + step);
    const all = shuffle(aboutIn(month, dark), rng).filter(
      ({ id }) => !kept.needs.some((one) => one.id === id),
    );
    const order = [
      ...all.filter(({ id }) => seen.last.slice(0, 3).some((one) => one.id === id)),
      ...all.filter(({ id }) => !seen.met.includes(id)).slice(0, 3),
      ...all,
    ];
    const hides = (haunt: Haunt) =>
      shuffle(
        HIDES.filter((one) => one.haunt === haunt),
        rng,
      );
    const [trees, water] = [hides('tree'), hides('water')];
    const grass = shuffle(
      OPEN.filter(([x, y]) => ASKERS.every(([u, v]) => Math.hypot(x - u, (y - v) * 0.8) > 0.17)),
      rng,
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
  }, [seed, step, month, dark, kept.needs, seen]);

  const { won, all } = countOf(kept);
  const isFirst = Object.keys(kept.helps).length === 0;
  const done = allHelped(kept);
  const next = YEAR[(step + 1) % YEAR.length]!;
  const comes = next.dark ? 'Läheb pimedaks' : COMES[seasonOf(next.month)];
  const helpedNow = open && kept.needs.find(({ id, done: is }) => id === open && is);
  const told = open && (hasPart(kept, open, 'fact') || helpedNow);
  return (
    <>
      <Stage className="deed-forest">
        {(size) =>
          ready && (
            <Scene
              key={step}
              size={size}
              season={season}
              night={dark}
              kept={kept}
              about={about}
              open={open}
              needs={isFirst ? kept.needs.slice(0, 1) : kept.needs}
              hand={isFirst && !task && !book}
              onAsk={(need) => {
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
                if (hasPart(kept, id, 'voice'))
                  hush.current = playRecording(voiceUrl(id), soundEnabled);
                else if (isAnimal(id)) callOut(id, soundEnabled);
                else playSound('hop', soundEnabled);
              }}
            />
          )
        }
      </Stage>
      <div className="deed-top" style={{ zIndex: 5000 }}>
        <div className="deed-prompt" role="status">
          <div>
            {open ? (
              <>
                <p>See on {nameOf(open)}.</p>
                {told && <p className="deed-more">{member(open).fact}</p>}
              </>
            ) : done ? (
              <p>Aitasid kõiki!</p>
            ) : (
              <>
                <p>{isFirst ? 'Metsaloomad vajavad sinu abi!' : 'Kellele läheme appi?'}</p>
                {isFirst && (
                  <p className="deed-more">Nii õpid neid tundma ja täidad oma metsaraamatu.</p>
                )}
              </>
            )}
          </div>
        </div>
        {children}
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
            <b>Metsaraamat</b>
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
          kept={kept}
          season={season}
          onClose={() => setTask(null)}
          onBegin={() => onBegin(task)}
        />
      )}
      {book && <Book kept={kept} season={season} onClose={() => setBook(false)} />}
    </>
  );
};
const COMES: Readonly<Record<Season, string>> = {
  winter: 'Tuleb talv',
  spring: 'Tuleb kevad',
  summer: 'Tuleb suvi',
  autumn: 'Tuleb sügis',
};

const WISHED = {
  dam: 'dam-2',
  acorns: 'acorn',
  glide: 'glider',
  dig: 'food-worm',
  honey: 'food-honey',
} as const;
/** What the help is about, as a picture. */
const Wish: React.FC<{ need: Need; season: Season; size: number }> = ({
  need: { id, kind },
  season,
  size,
}) => {
  if (kind === 'tracks')
    return <Trace id={id} size={size * 0.9} className={`forest-print-${season} deed-print`} />;
  if (kind === 'young')
    return (
      <span className="deed-shade">
        <Fitted drawing={lookYoung(id)} width={size} height={size} act="stand" />
      </span>
    );
  if (kind === 'storm')
    return (
      <CloudLightning size={size * 0.8} strokeWidth={2.2} aria-hidden className="deed-torch" />
    );
  if (kind === 'hungry')
    return <Utensils size={size * 0.68} strokeWidth={2.4} aria-hidden className="deed-torch" />;
  if (kind === 'riddle')
    return (
      <b className="deed-question" style={{ fontSize: size * 0.8 }}>
        ?
      </b>
    );
  if (kind === 'voice')
    return <Volume2 size={size * 0.74} strokeWidth={2.4} aria-hidden className="deed-torch" />;
  if (kind === 'night')
    return <Flashlight size={size * 0.72} strokeWidth={2.2} aria-hidden className="deed-torch" />;
  if (kind === 'hunt')
    return <Fitted drawing={look('mouse', season)} width={size} height={size} act="stand" />;
  return <Fitted drawing={piece(WISHED[kind])} width={size} height={size} whole />;
};

const TaskCard: React.FC<{
  need: Need;
  kept: Kept;
  season: Season;
  onClose: () => void;
  onBegin: () => void;
}> = ({ need, kept, season, onClose, onBegin }) => {
  const { title, text } = taskOf(need);
  const part = brings(kept, need);
  return (
    <div className="deed-end" role="dialog" aria-label={title} data-testid="deed-task">
      <div className="ui-card deed-end-card deed-task">
        <div className="deed-task-who flex items-end justify-center gap-4">
          <Fitted drawing={look(need.id, season)} width={132} height={124} act="stand" />
          <Wish need={need} season={season} size={78} />
        </div>
        <h2 className="ui-title">{title}</h2>
        <p className="deed-fact">{text}</p>
        <p className="deed-promise">
          <BookOpen size={22} strokeWidth={2.4} aria-hidden className="shrink-0" />
          {part
            ? `Raamatusse saad ${partName(part, need.id)}.`
            : need.kind === 'night'
              ? 'Kas leiad kellegi, keda sa veel ei tunne?'
              : 'See osa on sul raamatus juba olemas.'}
        </p>
        <div className="flex items-center justify-center gap-5">
          <button
            type="button"
            className="ui-sign"
            style={{ width: 60, height: 60 }}
            aria-label="Tagasi"
            onClick={onClose}
          >
            <X size={28} strokeWidth={3} aria-hidden />
          </button>
          <button
            type="button"
            className="ui-sign ui-sign-main"
            style={{ width: 84, height: 84 }}
            aria-label="Mängima"
            data-testid="deed-play"
            onClick={onBegin}
          >
            <Play size={40} strokeWidth={3} fill="currentColor" aria-hidden />
          </button>
        </div>
      </div>
    </div>
  );
};

type About = readonly {
  who: Member;
  place: (typeof HIDES)[number] | (typeof OPEN)[number];
}[];

const Scene: React.FC<{
  size: Size;
  season: Season;
  night: boolean;
  kept: Kept;
  about: About;
  open: string | null;
  needs: readonly Need[];
  /** The first bubble of all has a hand on it. */
  hand: boolean;
  onAsk: (need: Need) => void;
  onTap: (id: string) => void;
}> = ({ size, season, night, kept, about, open, needs, hand, onAsk, onTap }) => {
  const layout = useMemo(() => layForest(size, { left: 0, top: 0, ...size }), [size]);
  const { unit } = layout;
  /** Those that walk go to and fro. */
  const [strays, setStrays] = useState<Record<string, number>>({});
  useEffect(() => {
    const walkers = about.filter(({ who }) => who.walks && who.haunt === 'ground');
    if (walkers.length === 0) return;
    const timer = setInterval(() => {
      const { id } = walkers[Math.floor(Math.random() * walkers.length)]!.who;
      setStrays((all) => ({ ...all, [id]: all[id] ? 0 : Math.random() < 0.5 ? -46 : 46 }));
    }, 1900);
    return () => clearInterval(timer);
  }, [about]);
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
          ...(kept.lodge && { pond: 'pond-lodge' as const }),
        })}
      />
      {Array.from({ length: kept.oaks }, (_, i) => {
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
      {about.map(({ who, place }) => {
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
              aria-label={who.name}
              className="absolute rounded-full"
              style={{ left: -tall / 2, top: -tall * 0.9, width: tall, height: tall }}
              onClick={() => onTap(who.id)}
            />
            {open === who.id && <NameTag name={who.name} up={tall + 26} />}
          </Walker>
        );
      })}
      {night && <div aria-hidden className="forest-night" />}
      {needs.map((need) => {
        const who = member(need.id);
        const spot = onGround(layout, ASKERS[kept.needs.indexOf(need)]!);
        const scale = unit * spot.scale * who.size;
        const tall = Math.max(52, 104 * scale);
        // One that flies is drawn off the ground.
        const y = spot.y - (who.id === 'bat' ? 40 * unit : 0);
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
              aria-label={need.done ? who.name : taskOf(need).title}
              className="absolute rounded-full"
              style={{
                left: -tall * 0.6,
                top: -tall * 1.1 - (need.done ? 0 : 74),
                width: tall * 1.2,
                height: tall * 1.15 + (need.done ? 0 : 74),
              }}
              onClick={tap}
            >
              {!need.done && (
                <span className="deed-bubble">
                  <Wish need={need} season={season} size={50} />
                </span>
              )}
            </button>
            {open === who.id && <NameTag name={who.name} up={tall + 26} />}
          </Walker>
        );
      })}
      {hand &&
        needs.slice(0, 1).map((need) => {
          const spot = onGround(layout, ASKERS[0]!);
          const tall = Math.max(52, 104 * unit * spot.scale * member(need.id).size);
          return <Hand key={need.id} from={{ x: spot.x + 8, y: spot.y - tall - 34 }} z={4700} />;
        })}
    </div>
  );
};
