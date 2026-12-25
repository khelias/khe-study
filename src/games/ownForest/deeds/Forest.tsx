/** Draft: the forest that leads to the deeds. Who is about is drawn anew each visit, by the real month and light. */
import React, { useEffect, useMemo, useState } from 'react';
import { BookOpen, X } from 'lucide-react';
import { isLow } from '../../../components/world/fit';
import { FlatPiece } from '../../../components/world/FlatPiece';
import { playSound } from '../../../engine/audio';
import { createRng, shuffle } from '../../../engine/rng';
import { isAnimal, isNight, seasonOf, type Season } from '../../../engine/ownForest';
import { Fitted } from '../Fitted';
import { layForest, onGround, THING_AT } from '../layout';
import { callOut, useForestTime } from '../useOwnForest';
import { Beaver } from './Beaver';
import { aboutIn, CAST, member, type Haunt } from './cast';
import { Jay } from './Jay';
import { Search } from './Search';
import { HIDES } from './night';
import { look, piece, useLoaded } from './pictures';
import { Ground, NameTag, Stage, Walker, type Size } from './Stage';
import { allThings } from './things';
import './deeds.css';

const VISITORS = 10;
/** Open places on the grass, as shares of its width and depth. */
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

/** What stays from one visit to the next, in this browser. */
interface Kept {
  met: string[];
  /** Whom the last nights brought. */
  lately: string[];
  oaks: number;
  lodge: boolean;
}
const KEY = 'oma-mets-draft';
const NOTHING: Kept = { met: [], lately: [], oaks: 0, lodge: false };
function readKept(): Kept {
  try {
    return { ...NOTHING, ...(JSON.parse(localStorage.getItem(KEY) ?? '{}') as Partial<Kept>) };
  } catch {
    return NOTHING;
  }
}

type Deed = 'night' | 'beaver' | 'jay';
const DEEDS: readonly { deed: Deed; who: string; name: string }[] = [
  { deed: 'night', who: 'owl', name: 'Öine mets' },
  { deed: 'beaver', who: 'beaver', name: 'Kopratamm' },
  { deed: 'jay', who: 'jay', name: 'Peidetud tõrud' },
];

export const Forest: React.FC<{
  level: number;
  soundEnabled?: boolean;
  children?: React.ReactNode;
}> = ({ level, soundEnabled = true, children }) => {
  const time = useForestTime();
  const [kept, setKept] = useState(readKept);
  const [deed, setDeed] = useState<Deed | null>(null);
  const [go, setGo] = useState(0);
  const keep = (change: (one: Kept) => Kept) =>
    setKept((one) => {
      const next = change(one);
      try {
        localStorage.setItem(KEY, JSON.stringify(next));
      } catch {
        // A browser that keeps nothing forgets the forest.
      }
      return next;
    });
  const meet = (ids: readonly string[]) =>
    keep((one) => ({ ...one, met: [...new Set([...one.met, ...ids])] }));
  const common = {
    level,
    soundEnabled,
    onAgain: () => setGo((n) => n + 1),
    onQuit: () => setDeed(null),
  };
  if (deed === 'night')
    return (
      <Search
        key={go}
        {...common}
        month={time.month}
        lately={kept.lately}
        onMet={(ids) => {
          meet(ids);
          keep((one) => ({ ...one, lately: [...new Set([...ids, ...one.lately])].slice(0, 8) }));
        }}
      />
    );
  if (deed === 'beaver')
    return <Beaver key={go} {...common} onHeld={() => keep((one) => ({ ...one, lodge: true }))} />;
  if (deed === 'jay')
    return (
      <Jay
        key={go}
        {...common}
        onGrown={(count) => keep((one) => ({ ...one, oaks: Math.min(12, one.oaks + count) }))}
      />
    );
  return (
    <Home
      time={time}
      kept={kept}
      soundEnabled={soundEnabled}
      onMeet={(id) => meet([id])}
      onDeed={setDeed}
    >
      {children}
    </Home>
  );
};

const Home: React.FC<{
  time: ReturnType<typeof useForestTime>;
  kept: Kept;
  soundEnabled: boolean;
  onMeet: (id: string) => void;
  onDeed: (deed: Deed) => void;
  children?: React.ReactNode;
}> = ({ time, kept, soundEnabled, onMeet, onDeed, children }) => {
  const season = seasonOf(time.month);
  const night = isNight(time);
  const ready = useLoaded(
    `forest ${season}`,
    () => [
      ...CAST.flatMap(({ id, walks }) => [
        look(id, season),
        ...(walks ? [look(id, season, 'left'), look(id, season, 'right')] : []),
      ]),
      piece('sprout'),
    ],
    [season],
  );
  const [book, setBook] = useState(false);
  const [open, setOpen] = useState<string | null>(null);
  // Drawn once a visit: those who were never met come first, and the rest by chance.
  const [met] = useState(kept.met);
  const [seed] = useState(() => Math.floor(Math.random() * 2 ** 31));
  const about = useMemo(() => {
    const rng = createRng(seed);
    const all = shuffle(aboutIn(time.month, night), rng);
    const order = [...all.filter(({ id }) => !met.includes(id)).slice(0, 5), ...all];
    const trees = shuffle(
      HIDES.filter(({ haunt }) => haunt === 'tree'),
      rng,
    );
    const water = shuffle(
      HIDES.filter(({ haunt }) => haunt === 'water'),
      rng,
    );
    const grass = shuffle([...OPEN], rng);
    const taken = new Set<string>();
    return order.flatMap((who) => {
      if (taken.size >= VISITORS || taken.has(who.id)) return [];
      const from: Record<Haunt, () => (typeof trees)[number] | (typeof grass)[number] | undefined> =
        {
          tree: () => trees.pop(),
          water: () => water.pop(),
          ground: () => grass.pop(),
        };
      const place = from[who.haunt]();
      if (!place) return [];
      taken.add(who.id);
      return [{ who, place }];
    });
  }, [seed, time.month, night, met]);

  return (
    <>
      <Stage className="deed-forest">
        {(size) =>
          ready && (
            <Scene
              size={size}
              season={season}
              night={night}
              kept={kept}
              about={about}
              open={open}
              onTap={(id) => {
                setOpen(id);
                onMeet(id);
                if (isAnimal(id)) callOut(id, soundEnabled);
                else playSound('hop', soundEnabled);
              }}
              onDeed={onDeed}
            />
          )
        }
      </Stage>
      <div className="deed-top" style={{ zIndex: 5000 }}>
        <button
          type="button"
          className="ui-icon-btn shrink-0"
          aria-label="Metsaraamat"
          data-testid="deed-book"
          onClick={() => setBook(true)}
        >
          <BookOpen size={26} strokeWidth={2.5} aria-hidden />
        </button>
        <div className="deed-prompt" role="status">
          {open ? (
            <p className="deed-says">{member(open).fact}</p>
          ) : (
            <p>
              Kohatud loomi: {kept.met.length} / {CAST.length}
            </p>
          )}
        </div>
        {children}
      </div>
      {book && <Book season={season} met={kept.met} onClose={() => setBook(false)} />}
    </>
  );
};

type About = readonly {
  who: ReturnType<typeof member>;
  place: (typeof HIDES)[number] | (typeof OPEN)[number];
}[];

const Scene: React.FC<{
  size: Size;
  season: Season;
  night: boolean;
  kept: Kept;
  about: About;
  open: string | null;
  onTap: (id: string) => void;
  onDeed: (deed: Deed) => void;
}> = ({ size, season, night, kept, about, open, onTap, onDeed }) => {
  const layout = useMemo(() => layForest(size, { left: 0, top: 0, ...size }), [size]);
  const { unit, dock } = layout;
  const low = isLow(size);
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
  const tile = Math.min((dock.width - 20) / 3, 210);
  return (
    <div className="absolute inset-0 isolate" data-testid="deed-forest" data-night={night}>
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
            {!kept.met.includes(who.id) && (
              <i aria-hidden className="deed-new" style={{ top: -tall - 6 }} />
            )}
            {open === who.id && <NameTag name={who.name} up={tall + 26} />}
          </Walker>
        );
      })}
      {night && <div aria-hidden className="forest-night" />}
      <div
        className={`deed-doors ${low ? 'deed-doors-low' : ''}`}
        style={{ left: dock.left, top: dock.top, width: dock.width, height: dock.height }}
      >
        {DEEDS.map(({ deed, who, name }) => (
          <button
            key={deed}
            type="button"
            data-testid={`deed-door-${deed}`}
            className="forest-card deed-door"
            style={low ? undefined : { width: tile }}
            onClick={() => onDeed(deed)}
          >
            <Fitted
              drawing={look(who, season)}
              width={low ? 70 : tile - 16}
              height={low ? (dock.height - 90) / 3 : Math.max(54, dock.height - 52)}
            />
            <span>{name}</span>
          </button>
        ))}
      </div>
    </div>
  );
};

const Book: React.FC<{ season: Season; met: readonly string[]; onClose: () => void }> = ({
  season,
  met,
  onClose,
}) => {
  const [open, setOpen] = useState<string | null>(null);
  const one = open ? member(open) : null;
  return (
    <div className="deed-end" role="dialog" aria-label="Metsaraamat">
      <div className="ui-card deed-book">
        <div className="flex items-center justify-between gap-3">
          <h2 className="ui-title">Metsaraamat</h2>
          <button type="button" className="ui-icon-btn" aria-label="Sulge" onClick={onClose}>
            <X size={24} strokeWidth={3} aria-hidden />
          </button>
        </div>
        <p className="deed-fact min-h-[3.2em]">
          {one
            ? met.includes(one.id)
              ? one.fact
              : 'Seda looma sa ei ole veel kohanud.'
            : `${met.length} / ${CAST.length}`}
        </p>
        <ul className="deed-pages">
          {CAST.map(({ id, name }) => {
            const has = met.includes(id);
            return (
              <li key={id}>
                <button
                  type="button"
                  aria-pressed={id === open}
                  className={`deed-face w-full ${id === open ? 'deed-face-on' : ''}`}
                  onClick={() => setOpen(id)}
                >
                  <span className={has ? '' : 'forest-unmet'}>
                    <Fitted drawing={look(id, season)} width={70} height={66} act="stand" />
                  </span>
                  <span>{has ? name : '?'}</span>
                </button>
              </li>
            );
          })}
        </ul>
      </div>
    </div>
  );
};
