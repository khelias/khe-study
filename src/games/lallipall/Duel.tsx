/** Two play on one device, in turns on one field: who takes more crates down. Free, and outside the round. */
import React, { useEffect, useRef } from 'react';
import { ArrowLeft, RotateCcw } from 'lucide-react';
import { playMoment, playSound } from '../../engine/audio';
import { usePhases } from '../../hooks/usePhases';
import { useProfileText } from '../../hooks/useProfileText';
import { useTranslation } from '../../i18n/useTranslation';
import { fill } from '../../utils/fill';
import { useAct, type OnField } from './act';
import { Throws, type Side } from './Counter';
import { Pad } from './Pad';
import {
  EACH,
  freshMatch,
  restedMatch,
  sideOf,
  thrownBy,
  winnerOf,
  withDown,
  type Match,
} from './play';
import { callHim, playEvent } from './sounds';
import { useThrowing } from './useThrowing';
import { cratesOn, DUELS, PLACES } from './tracks';

const SIDES: readonly Side[] = ['green', 'red'];
/** The jumper of each side. */
const WOOL: Readonly<Record<Side, string>> = { green: '#4f9a4a', red: '#cf4a3f' };

const trackOf = (game: number) => DUELS[PLACES[game % PLACES.length]!];

interface DuelProps extends OnField {
  /** The game goes on from here when the field had to be made anew. */
  matchRef: React.RefObject<Match | null>;
  onQuit: () => void;
}

export const Duel: React.FC<DuelProps> = ({
  fieldRef,
  actRef,
  made,
  paused,
  soundEnabled,
  hat,
  matchRef,
  onQuit,
}) => {
  const text = useTranslation().games.lallipall;
  const { formatText } = useProfileText();
  const { now, nowRef, change } = usePhases<Match>(
    () => matchRef.current ?? freshMatch(0),
    (match) => {
      matchRef.current = match;
    },
  );
  const { phase, game, throws, score } = now;
  const { held, pad } = useThrowing({
    fieldRef,
    soundEnabled,
    made: () => nowRef.current.throws,
    change,
  });
  const turn = sideOf(game, throws.length - (phase === 'aim' ? 0 : 1));
  const thrown = SIDES.map((_, i) => thrownBy(game, throws.length, i));

  /** The next one throws, or the game is over. */
  const goOn = (left: number) => {
    const field = fieldRef.current;
    const match = nowRef.current;
    const next = restedMatch(match, left, cratesOn(trackOf(match.game)));
    change(next);
    const best = winnerOf(next.score);
    const side = next.phase === 'end' ? best : sideOf(next.game, next.throws.length);
    if (side !== null) field?.jumper(WOOL[SIDES[side]!]);
    if (next.phase === 'end') field?.setMood('joy');
  };
  const layRef = useRef<() => void>(() => undefined);
  useEffect(() => {
    layRef.current = () => {
      const field = fieldRef.current;
      if (!field) return;
      field.wear(hat, true);
      goOn(field.lay(trackOf(nowRef.current.game), nowRef.current.throws));
    };
  });
  useEffect(() => {
    layRef.current();
  }, [made, game]);

  useAct(actRef, {
    onEvent: (event) => {
      playEvent(event, soundEnabled);
      if (event.what !== 'gone') return;
      change({ score: withDown(nowRef.current, 1), left: event.left });
    },
    onStill: () => {
      change({ phase: 'back' });
      playSound('hop', soundEnabled);
    },
    onHome: () => {
      goOn(nowRef.current.left);
      if (nowRef.current.phase !== 'end') return;
      fieldRef.current?.confetti();
      playMoment('streak', soundEnabled);
      callHim(soundEnabled);
    },
  });

  const best = winnerOf(score);
  const winner = best === null ? null : SIDES[best]!;
  const side = SIDES[turn]!;
  const said =
    phase === 'end'
      ? winner
        ? text.sides[winner].won
        : text.draw
      : phase === 'aim' && !held
        ? text.sides[side][throws.length === 0 ? 'begins' : 'turn']
        : '';
  return (
    <div data-testid="lalli-duel" data-phase={phase} data-turn={side} className="absolute inset-0">
      <Pad label={text.field} aims={phase === 'aim'} off={paused || phase === 'end'} {...pad} />
      <div className="lalli-top">
        <button
          type="button"
          className="ui-icon-btn shrink-0"
          aria-label={text.back}
          onClick={onQuit}
        >
          <ArrowLeft size={26} strokeWidth={2.8} aria-hidden />
        </button>
        {SIDES.map((one, i) => (
          <div
            key={one}
            data-testid={`lalli-${one}`}
            data-score={score[i]}
            className={`lalli-side lalli-${one} ${(phase === 'end' ? one === winner : i === turn) ? 'lalli-plays' : ''}`}
          >
            <span className="sr-only">
              {fill(text.score, { name: text.sides[one].name, count: score[i]! })}
            </span>
            <Throws
              left={EACH - thrown[i]!}
              all={EACH}
              side={one}
              label={fill(text.throws, { count: EACH - thrown[i]! })}
            />
            <b aria-hidden>{score[i]}</b>
          </div>
        ))}
      </div>
      <p role="status" className="lalli-said" data-testid="lalli-said">
        {said && phase !== 'end' && <span className="world-say">{formatText(said)}</span>}
        {phase === 'end' && <span className="sr-only">{formatText(said)}</span>}
      </p>
      {phase === 'end' && (
        <div className="lalli-foot" data-testid="lalli-duel-end">
          <h2 className="ui-title ui-title-cut">{formatText(said)}</h2>
          <div className="flex flex-wrap justify-center gap-3">
            <button type="button" className="ui-btn" onClick={onQuit}>
              <ArrowLeft size={22} strokeWidth={3} aria-hidden />
              {text.back}
            </button>
            <button
              type="button"
              className="ui-btn ui-btn-primary"
              onClick={() => change(freshMatch(game + 1))}
            >
              <RotateCcw size={22} strokeWidth={3} aria-hidden />
              {text.again}
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
