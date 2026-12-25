/** Draft: someone calls unseen, and the child tells by the voice who it is; at last one is sought by its call alone. */
import React, { useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { Volume2 } from 'lucide-react';
import { fetchRecording, playMoment, playRecording, playSound } from '../../../engine/audio';
import { createRng } from '../../../engine/rng';
import { seasonOf, type ForestThing, type Season } from '../../../engine/ownForest';
import { isLarge, isLow } from '../../../components/world/fit';
import { clamp } from '../../../utils/clamp';
import { Fitted } from '../Fitted';
import { onGround } from '../layout';
import { COVERTS, covertOf, dealListening, type Listening } from './calling';
import { CALLS, voiceMs, voiceUrl } from './calls';
import { member } from './cast';
import { useEnd, useLater, useSaid, useStuck } from './go';
import { GainContext } from './Help';
import { large, nameOf } from './names';
import { YEAR } from './needs';
import { look, useLoaded } from './pictures';
import {
  EndCard,
  Ground,
  Hand,
  NameTag,
  Prompt,
  Stage,
  Walker,
  type DeedProps,
  type Size,
} from './Stage';
import { layNear } from './things';
import { FlatPiece } from '../../../components/world/FlatPiece';
import { thingDrawing } from '../pictures';

const EDGE: readonly (readonly [ForestThing, number])[] = [
  ['birches', 0.2],
  ['oldtree', 0.72],
  ['aspens', 0.97],
];
/** Where one calls unseen, and where it comes to when it has been told. */
const UNSEEN = [0.5, 0.16] as const;
const CAME = [0.5, 0.5] as const;
/** So long it is quiet before the same call comes again. */
const QUIET = 3200;

/** One voice at a time, and whose it is while it sounds; nobody calls while the page is out of sight. */
function useCall(soundEnabled: boolean) {
  const stop = useRef<() => void>(() => undefined);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const [calling, setCalling] = useState<string | null>(null);
  const [last, setLast] = useState<string | null>(null);
  const [away, setAway] = useState(false);
  const hush = useCallback(() => {
    stop.current();
    clearTimeout(timer.current);
    setCalling(null);
  }, []);
  /** Whatever comes in the meantime takes the place of a call that waits its turn. */
  const call = useCallback(
    (id: string, after = 0) => {
      hush();
      const begin = () => {
        stop.current = playRecording(voiceUrl(id), soundEnabled);
        setCalling(id);
        setLast(id);
        timer.current = setTimeout(() => setCalling(null), voiceMs(id));
      };
      if (after) timer.current = setTimeout(begin, after);
      else begin();
    },
    [hush, soundEnabled],
  );
  useEffect(() => {
    const look = () => {
      setAway(document.hidden);
      if (document.hidden) hush();
    };
    document.addEventListener('visibilitychange', look);
    return () => {
      document.removeEventListener('visibilitychange', look);
      stop.current();
      clearTimeout(timer.current);
    };
  }, [hush]);
  return { calling, last, away, call };
}

/** The call as it is seen, for one who does not hear well too. */
const Sounds: React.FC<{ x: number; y: number }> = ({ x, y }) => (
  <span aria-hidden className="deed-sounds" style={{ left: x, top: y, zIndex: 3450 }}>
    <i />
    <i />
    <i />
  </span>
);

export const Voice: React.FC<DeedProps & { id: string; step: number; first: boolean }> = (
  props,
) => {
  const { id, level, step } = props;
  const season = seasonOf(YEAR[step]!.month);
  const [deal] = useState(() =>
    dealListening(id, level, step, createRng(Math.floor(Math.random() * 2 ** 31))),
  );
  const all = [
    ...new Set([...deal.unseen.flatMap(({ faces }) => faces), ...deal.hidden.map((one) => one.id)]),
  ];
  const ready = useLoaded(
    `voice ${season} ${all.join(' ')}`,
    () => all.flatMap((one) => [look(one, season), look(one, season, 'left')]),
    [season],
  );
  // Without sound, or a voice that does not come, a word says what is heard.
  const [lost, setLost] = useState(false);
  useEffect(() => {
    for (const one of all)
      void fetchRecording(voiceUrl(one)).then((here) => {
        if (!here) setLost(true);
      });
    // They stay the same for the whole go.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return (
    <Stage>
      {(size) =>
        ready && (
          <Listen
            {...props}
            size={size}
            season={season}
            deal={deal}
            silent={lost || !props.soundEnabled}
          />
        )
      }
    </Stage>
  );
};

const Listen: React.FC<
  DeedProps & {
    id: string;
    step: number;
    first: boolean;
    size: Size;
    season: Season;
    deal: Listening;
    silent: boolean;
  }
> = ({ id, step, first, soundEnabled, size, season, deal, silent, onAgain, onQuit, onHelped }) => {
  const layout = useMemo(() => layNear(size), [size]);
  const { unit } = layout;
  const [round, setRound] = useState(0);
  const [found, setFound] = useState(false);
  /** Who has been taken for it in vain this time. */
  const [tried, setTried] = useState<readonly string[]>([]);
  /** Who was heard last behind its covert. */
  const [heard, setHeard] = useState<string | null>(null);
  const { calling, last, away, call } = useCall(soundEnabled);
  const [wrong, setWrong] = useSaid<string>(5200);
  const later = useLater();
  const seeks = round === 2;
  const asked = seeks ? null : deal.unseen[round]!;
  const meant = asked?.caller ?? id;
  const done = seeks && found;
  const over = useEnd(done, onHelped, soundEnabled, 1600 + voiceMs(id), 1 + voiceMs(id) / 1000);
  const stuck = useStuck(
    `${round} ${tried.length} ${heard}`,
    found,
    first && !seeks ? 9000 : 15_000,
  );
  const gain = useContext(GainContext);
  const grown = isLarge(size) ? 1.45 : 1.6;

  // The one that is not seen calls again and again, until somebody has told who it is.
  useEffect(() => {
    if (seeks || found || calling || away) return;
    const timer = setTimeout(() => call(meant), last === meant ? QUIET : 900);
    return () => clearTimeout(timer);
  }, [seeks, found, calling, away, call, meant, last]);

  const right = () => {
    setFound(true);
    setWrong(null);
    playMoment('right', soundEnabled);
    call(meant, 900);
    if (seeks) return;
    later(
      () => {
        setRound((now) => now + 1);
        setFound(false);
        setTried([]);
        setHeard(null);
      },
      900 + voiceMs(meant) + 1500,
    );
  };
  const choose = (one: string) => {
    if (found || tried.includes(one)) return;
    if (one === meant) return right();
    setTried((now) => [...now, one]);
    setWrong(one);
    playMoment('wrong', soundEnabled);
    // It calls too, so that the two can be told apart.
    call(one, 450);
  };
  const listenAt = (one: string) => {
    if (found || tried.includes(one)) return;
    setWrong(null);
    setHeard(one);
    call(one);
  };

  const { dark } = YEAR[step]!;
  const spots = asked
    ? [{ id: asked.caller, by: covertOf(asked.caller), at: UNSEEN }]
    : deal.hidden.map((one) => ({ ...one, at: COVERTS[one.by] }));
  // Alone on the grass even a small bird is there to be seen.
  const sizeOf = (one: string) =>
    seeks ? clamp(member(one).size, 0.72, 0.95) * grown : clamp(member(one).size, 1, 1.15) * 1.7;
  const name = nameOf(meant);
  const does = (one: string) => CALLS[one]!.does;
  const say = found
    ? `Õige, ${name} ${does(meant)}!`
    : wrong
      ? `Ei, nii ${does(wrong)} ${nameOf(wrong)}.`
      : seeks
        ? `Kus on ${name}?`
        : 'Kes nii teeb?';
  const cue =
    silent && !wrong && (seeks ? heard && `Siin keegi ${does(heard)}.` : `Keegi ${does(meant)}.`);
  const more = found
    ? CALLS[meant]!.says
    : seeks && !heard
      ? 'Kõik läksid peitu. Puuduta peidukohti ja kuula!'
      : wrong && !seeks
        ? 'Kuula veel ja vali uuesti.'
        : cue || undefined;
  const target = spots.find((one) => one.id === meant)!;
  const aim = onGround(layout, target.at);
  return (
    <div
      data-testid="deed-voice"
      data-round={round}
      data-meant={found ? undefined : meant}
      data-calling={calling ?? undefined}
      className="absolute inset-0 isolate"
    >
      <Ground
        layout={layout}
        season={season}
        things={EDGE.map(([thing, across]) => ({ thing, ...onGround(layout, [across, -0.06]) }))}
      />
      {spots.map(({ id: one, by, at }) => {
        const spot = onGround(layout, at);
        const isOut = one === meant ? found : tried.includes(one);
        const sounds = calling === one && !isOut;
        const own = sizeOf(one);
        const wide = Math.max(76, 120 * unit * spot.scale);
        const came = seeks
          ? { x: spot.x, y: spot.y + 14 * unit, scale: spot.scale }
          : onGround(layout, CAME);
        return (
          <React.Fragment key={`${round} ${by}`}>
            <span
              className="absolute left-0 top-0"
              data-thing={by}
              style={{
                transform: `translate(${spot.x}px, ${spot.y}px)`,
                zIndex: Math.round(spot.y),
              }}
            >
              <span className={`block ${sounds ? 'deed-calls-out' : ''}`}>
                <FlatPiece
                  {...thingDrawing(by, season)}
                  x={0}
                  y={0}
                  size={unit * spot.scale * (seeks ? 1.05 : 1.35)}
                />
              </span>
            </span>
            {sounds && <Sounds x={spot.x} y={spot.y - 42 * unit * spot.scale} />}
            {isOut && (
              <Walker
                id={one}
                season={season}
                x={came.x}
                y={came.y}
                size={unit * came.scale * own}
                z={one === meant ? 3400 : 3300}
                act={one === meant || calling === one ? 'sing' : 'idle'}
                className={one === meant ? 'deed-found deed-comes-out' : 'deed-comes-out'}
              >
                <NameTag name={nameOf(one)} up={100 * own * unit * came.scale + 26} />
              </Walker>
            )}
            {!isOut && (
              <button
                type="button"
                data-testid="deed-covert"
                data-by={by}
                aria-label="Kuula"
                className="absolute rounded-full"
                style={{
                  left: spot.x - wide / 2,
                  top: spot.y - wide * 0.85,
                  width: wide,
                  height: wide,
                  zIndex: 3500,
                }}
                onClick={() => listenAt(one)}
              >
                {seeks && heard === one && <i aria-hidden className="deed-heard" />}
              </button>
            )}
          </React.Fragment>
        );
      })}
      {dark && <div aria-hidden className="forest-night deed-moonlit" />}
      {seeks && stuck && (
        <i
          aria-hidden
          className="deed-call"
          style={{ left: aim.x, top: aim.y - 40 * unit, zIndex: 3600 }}
        />
      )}
      {seeks && first && !heard && (
        <Hand
          from={{
            x: onGround(layout, spots[0]!.at).x,
            y: onGround(layout, spots[0]!.at).y - 30 * unit,
          }}
          z={4000}
        />
      )}
      <div className="absolute inset-x-0 top-0" style={{ zIndex: 4200 }}>
        <Prompt
          say={say}
          more={more}
          sign={
            seeks && !found ? (
              <Fitted
                drawing={look(id, season)}
                width={isLow(size) ? 44 : 60}
                height={isLow(size) ? 42 : 56}
                act="stand"
              />
            ) : undefined
          }
          onQuit={onQuit}
        />
      </div>
      <div className={`deed-foot ${seeks ? 'deed-foot-mid' : ''}`}>
        {asked && !found && (
          <div className="deed-faces" data-testid="deed-faces">
            {asked.faces.map((one) => {
              const isTried = tried.includes(one);
              return (
                <button
                  key={one}
                  type="button"
                  data-testid="deed-who"
                  data-who={one}
                  aria-label={nameOf(one)}
                  disabled={isTried}
                  className={`deed-face ${isTried ? 'deed-face-out' : ''} ${stuck && one === meant ? 'deed-face-hint' : ''} ${calling === one && isTried ? 'deed-calls-out' : ''}`}
                  onClick={() => choose(one)}
                >
                  <Fitted
                    drawing={look(one, season)}
                    width={isLow(size) ? 58 : 80}
                    height={isLow(size) ? 48 : 74}
                    act="stand"
                  />
                  <span>{large(nameOf(one))}</span>
                </button>
              );
            })}
          </div>
        )}
        {seeks && heard && !found && !tried.includes(heard) && (
          <button
            type="button"
            className="ui-btn deed-on"
            data-testid="deed-here"
            onClick={() => {
              playSound('tap', soundEnabled);
              choose(heard);
            }}
          >
            <Volume2 size={26} strokeWidth={2.6} aria-hidden /> Siin on {name}!
          </button>
        )}
      </div>
      {over && (
        <EndCard
          title="Sul on head kõrvad!"
          season={season}
          who={gain ? [] : deal.hidden.map((one) => one.id)}
          onAgain={onAgain}
          onQuit={onQuit}
        />
      )}
    </div>
  );
};
