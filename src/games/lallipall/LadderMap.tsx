/** The map: sixty numbered stones in the bog, a crate after a level, and he on the next one. */
import React, { useLayoutEffect, useRef } from 'react';
import { ArrowRight, Lock, Star, Users, Volume2, VolumeX } from 'lucide-react';
import { Figure } from '../../components/lallipall/Figure';
import { playSound } from '../../engine/audio';
import { CRATES, lastOf, type Climb } from '../../engine/lallipall';
import { useTranslation } from '../../i18n/useTranslation';
import { useGameStore } from '../../stores/gameStore';
import { fill } from '../../utils/fill';
import { Back } from './Back';
import { CrateIcon } from './Counter';
import {
  crateOf,
  earnedOf,
  isOpen,
  levelOf,
  nextOf,
  standsOn,
  starsIn,
  type CrateState,
} from './climbUp';
import { HatIcon } from './HatIcon';
import { LADDER } from './ladder';
import { StarRow } from './StarRow';
import shore from './art/shore.webp';

/** The way in units of a phone's width: how far apart its places are, and how far it swings to the sides. */
const WIDE = 390;
const STEP = 80;
const SWING = 112;
const TURN = 0.8;
const BELOW = 170;
const ABOVE = 330;
/** Pixels between the shore and him as the map opens. */
const AHEAD = 90;

type Stop = { track: number } | { crate: number };
const STOPS: readonly Stop[] = LADDER.flatMap((_, track) => {
  const level = levelOf(track);
  return CRATES[level] && track === lastOf(level) ? [{ track }, { crate: level }] : [{ track }];
});
const HIGH = ABOVE + (STOPS.length - 1) * STEP + BELOW;
const placeOf = (step: number) => ({
  x: WIDE / 2 + SWING * Math.sin(step * TURN - 1),
  y: HIGH - BELOW - step * STEP,
});
const WAY = Array.from({ length: (STOPS.length - 1) * 4 + 1 }, (_, i) => placeOf(i / 4))
  .map(({ x, y }) => `${x.toFixed(1)} ${y.toFixed(1)}`)
  .join('L');
/** Lily pads beside the way, on the side it does not swing to. */
const PADS = STOPS.flatMap((_, step) => {
  const { x, y } = placeOf(step);
  const off = ((step * 53) % 60) + 88;
  const at = x > WIDE / 2 ? x - off - 40 : x + off + 40;
  return step % 3 === 1 ? [] : [{ x: at, y: y + ((step * 37) % 50) - 20, r: 8 + ((step * 7) % 9) }];
});
const unit = (of: number) => `calc(var(--unit) * ${of.toFixed(1)})`;

/** Where the map leads: a track by its number, a game for two or his hats. */
export type Where = number | 'two' | 'hats';

interface LadderMapProps {
  climb: Climb;
  soundEnabled: boolean;
  onGo: (to: Where) => void;
  onQuit: () => void;
}

export const LadderMap: React.FC<LadderMapProps> = ({ climb, soundEnabled, onGo, onQuit }) => {
  const t = useTranslation();
  const words = t.games.lallipall;
  const toggleSound = useGameStore((state) => state.toggleSound);
  const SoundIcon = soundEnabled ? Volume2 : VolumeX;
  const next = nextOf(climb);
  const earned = earnedOf(climb);
  const his = standsOn(climb);
  const wayRef = useRef<HTMLDivElement>(null);
  const shoreRef = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const way = wayRef.current;
    const here = way?.querySelector<HTMLElement>('.lalli-here')?.parentElement;
    if (!way || !here) return;
    // What comes after him is clear of the shore too.
    const shoreEnds = shoreRef.current?.offsetHeight ?? 0;
    way.scrollTop = here.offsetTop - Math.max(way.clientHeight * 0.55, shoreEnds + AHEAD);
  }, []);
  const go = (to: Where) => () => {
    playSound('tap', soundEnabled);
    onGo(to);
  };
  return (
    <div className="lalli-map" data-testid="lalli-map" data-next={his + 1}>
      <div ref={wayRef} className="lalli-way" tabIndex={-1}>
        <div className="lalli-way-in" style={{ height: unit(HIGH) }}>
          <svg viewBox={`0 0 ${WIDE} ${HIGH}`} aria-hidden className="lalli-way-line">
            {PADS.map(({ x, y, r }, i) => (
              <ellipse key={i} cx={x} cy={y} rx={r} ry={r * 0.45} />
            ))}
            <path d={`M${WAY}`} />
          </svg>
          {STOPS.map((stop, step) => {
            // A crate lies a little nearer to the next stone, clear of the hat of whoever is under it.
            const { x, y } = placeOf('crate' in stop ? step + 0.2 : step);
            const place = { left: unit(x), top: unit(y) };
            if ('crate' in stop)
              return (
                <Crate
                  key={`crate-${stop.crate}`}
                  place={place}
                  state={crateOf(climb, stop.crate)!}
                  onOpen={go(lastOf(stop.crate))}
                />
              );
            const { track } = stop;
            return (
              <Stone
                key={track}
                number={track + 1}
                place={place}
                stars={climb.won[track] ?? 0}
                open={isOpen(climb, track)}
                isNext={track === next}
                onGo={go(track)}
              >
                {track === his && (
                  <span aria-hidden className="lalli-here">
                    <Figure hat={climb.hat} />
                  </span>
                )}
              </Stone>
            );
          })}
        </div>
      </div>
      <div
        ref={shoreRef}
        aria-hidden
        className="lalli-shore"
        style={{ backgroundImage: `url(${shore})` }}
      />
      <div className="lalli-top justify-between">
        <Back onClick={onQuit} />
        <div className="flex gap-2">
          <button
            type="button"
            className="ui-icon-btn pointer-events-auto shrink-0"
            aria-label={t.menu.sound}
            aria-pressed={soundEnabled}
            onClick={toggleSound}
          >
            <SoundIcon size={26} strokeWidth={2.6} aria-hidden />
          </button>
          <p className="ui-btn pointer-events-auto gap-1.5 !px-4 text-xl">
            <Star size={26} strokeWidth={2} aria-hidden className="lalli-lit" />
            <span className="sr-only">{words.starsInAll}</span>
            {starsIn(climb)}
          </p>
        </div>
      </div>
      <div className="lalli-map-foot">
        <button
          type="button"
          className="ui-icon-btn shrink-0"
          aria-label={words.hats}
          onClick={go('hats')}
        >
          <HatIcon size={30} />
        </button>
        {(earned !== null || next !== null) && (
          <button type="button" className="ui-btn ui-btn-primary" onClick={go(his)}>
            {earned === null ? fill(words.playTrack, { count: his + 1 }) : words.openCrate}
            <ArrowRight size={24} strokeWidth={3} aria-hidden />
          </button>
        )}
        <button
          type="button"
          className="ui-icon-btn shrink-0"
          aria-label={words.two}
          onClick={go('two')}
        >
          <Users size={26} strokeWidth={2.6} aria-hidden />
        </button>
      </div>
    </div>
  );
};

const Stone: React.FC<{
  number: number;
  place: React.CSSProperties;
  stars: number;
  open: boolean;
  isNext: boolean;
  onGo: () => void;
  children?: React.ReactNode;
}> = ({ number, place, stars, open, isNext, onGo, children }) => {
  const words = useTranslation().games.lallipall;
  const says = !open ? words.stone.locked : stars > 0 ? words.stone.won : words.stone.open;
  return (
    <div className={`lalli-stone ${open ? '' : 'lalli-shut'}`} style={place}>
      <button
        type="button"
        data-track={number}
        aria-label={fill(says, { count: number, stars })}
        aria-current={isNext || undefined}
        disabled={!open}
        onClick={onGo}
      >
        <svg viewBox="0 0 96 76" aria-hidden>
          <ellipse className="lalli-leaf" cx="48" cy="45" rx="47" ry="30" />
          <path className="lalli-bark" d="M6 30v10a42 27 0 0 0 84 0V30Z" />
          <ellipse className="lalli-wood" cx="48" cy="30" rx="42" ry="27" />
          <ellipse className="lalli-ring" cx="48" cy="30" rx="35" ry="22" />
        </svg>
        <b>
          {number}
          {!open && <Lock size="0.62em" strokeWidth={3} aria-hidden />}
        </b>
      </button>
      {stars > 0 && <StarRow lit={stars} size={24} />}
      {children}
    </div>
  );
};

const Crate: React.FC<{
  place: React.CSSProperties;
  state: CrateState;
  onOpen: () => void;
}> = ({ place, state, onOpen }) => {
  const words = useTranslation().games.lallipall;
  return state === 'earned' ? (
    <button
      type="button"
      className="lalli-chest lalli-earned"
      style={place}
      aria-label={words.openCrate}
      onClick={onOpen}
    >
      <CrateIcon size={52} />
    </button>
  ) : (
    <span
      role="img"
      aria-label={state === 'open' ? words.emptyCrate : words.closedCrate}
      className={`lalli-chest ${state === 'open' ? 'lalli-empty' : ''}`}
      style={place}
    >
      <CrateIcon size={44} />
    </span>
  );
};
