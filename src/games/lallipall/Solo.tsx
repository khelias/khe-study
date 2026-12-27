/** A cleared track played again for its golden crate. Free, outside the round, and as often as one likes. */
import React from 'react';
import { ArrowRight, RotateCcw } from 'lucide-react';
import { playMoment, playSound } from '../../engine/audio';
import { usePhases } from '../../hooks/usePhases';
import { useTranslation } from '../../i18n/useTranslation';
import { useGameStore } from '../../stores/gameStore';
import type { Flyer } from '../../engine/lallipall';
import { useAct, type OnField } from './act';
import { Back } from './Back';
import { CrateIcon, Crates, Throws } from './Counter';
import { Cast } from './Cast';
import { ThrowPad } from './FlightPad';
import { friendSays } from './friendSays';
import { flyerOn, hasChoice, PLAYABLE, trackOf } from './friends';
import { afterThrow, type Flight } from './play';
import { callWin } from './sounds';
import type { Throw } from './stage/sim';
import { fewOf, firstOf, isGolden, openOf } from './tracks';
import { useHeard, useLaying } from './useLaying';
import { useThrowing } from './useThrowing';

interface SoloPlay {
  phase: Flight | 'golden' | 'cleared' | 'missed';
  throws: readonly Throw[];
  left: number;
  /** Whom the child throws, where it may choose. */
  who: Flyer;
  /** The last throw took no crate down. */
  wasted: boolean;
}
const FRESH: Omit<SoloPlay, 'who'> = { phase: 'aim', throws: [], left: 0, wasted: false };
/** The words of these are about the golden crate. */
const ABOUT_GOLD: readonly SoloPlay['phase'][] = ['aim', 'golden', 'cleared'];
const ENDS: readonly SoloPlay['phase'][] = ['golden', 'cleared', 'missed'];

interface SoloProps extends OnField {
  id: string;
  /** Another track, or back to the page of them. */
  onPick: (track: string | null) => void;
}

export const Solo: React.FC<SoloProps> = ({
  id,
  fieldRef,
  actRef,
  made,
  paused,
  soundEnabled,
  hat,
  flyers,
  portraits,
  onPick,
}) => {
  const text = useTranslation().games.lallipall;
  const winGold = useGameStore((state) => state.winGold);
  const cleared = useGameStore((state) => state.activeLearnerProfile.ball.cleared);
  const track = trackOf(id);
  const { now, nowRef, change } = usePhases<SoloPlay>(
    { ...FRESH, who: flyerOn(track, 'lalli') },
    () => undefined,
  );
  const { phase, throws, left, who } = now;
  const { held, pad } = useThrowing({
    fieldRef,
    soundEnabled,
    change,
  });

  /** A throw is over: the crates are down, there is one more, or that was all. */
  const goOn = (stand: number) => {
    const field = fieldRef.current;
    const count = nowRef.current.throws.length;
    const next = afterThrow(stand, count, track.throws);
    if (next !== 'joy') {
      if (next === 'lost') field?.setMood('sad');
      return change({
        phase: next === 'lost' ? 'missed' : 'aim',
        left: stand,
        wasted: field?.wasted() ?? false,
      });
    }
    const golden = isGolden(track, count);
    change({ phase: golden ? 'golden' : 'cleared', left: 0 });
    field?.setMood('joy');
    playMoment(golden ? 'streak' : 'right', soundEnabled);
    callWin(soundEnabled, field?.flyer());
    if (!golden) return;
    field?.gild();
    winGold(firstOf(id));
  };
  const lay = useLaying({
    fieldRef,
    made,
    change,
    lay: (field) => {
      field.jumper(null);
      field.wear(hat, true);
      return field.lay(track, nowRef.current.throws, nowRef.current.who);
    },
    onLaid: (stand) =>
      nowRef.current.throws.length === 0 ? change({ phase: 'aim', left: stand }) : goOn(stand),
  });
  const again = () => {
    playSound('tap', soundEnabled);
    change(FRESH);
    lay();
  };
  const heard = useHeard(fieldRef, soundEnabled, change);
  useAct(actRef, {
    ...heard,
    onHome: () => goOn(nowRef.current.left),
  });

  const few = fewOf(track);
  const ofFriend = friendSays(phase, who, throws, text.friends);
  /** What is said in a phase: the question before the first throw, what an animal waits for, the end. */
  const says: Partial<Record<SoloPlay['phase'], string>> = {
    aim: throws.length === 0 ? text.asks[few] : ofFriend,
    again: text.again_pull,
    swing: text.swing,
    fly: ofFriend,
    point: ofFriend,
    golden: text.golden[few],
    cleared: text.almost[few],
    missed: text.missed,
  };
  const said = held ? '' : says[phase];
  const open = openOf(cleared);
  const next = PLAYABLE.slice(PLAYABLE.findIndex((one) => one.id === id) + 1).find((one) =>
    open.has(one.id),
  );
  const over = ENDS.includes(phase);
  return (
    <div data-testid="lalli-solo" data-phase={phase} data-track={id} className="absolute inset-0">
      <ThrowPad
        text={text}
        fieldRef={fieldRef}
        phase={phase}
        who={who}
        off={paused || over}
        pad={pad}
      />
      <div className="lalli-top">
        <Back onClick={() => onPick(null)} />
        <div className="lalli-side lalli-plays mx-auto">
          <Throws left={track.throws - throws.length} all={track.throws} gold={track.gold} />
          <Crates left={left} />
        </div>
        <button
          type="button"
          className="ui-icon-btn shrink-0"
          aria-label={text.again}
          disabled={throws.length === 0}
          onClick={again}
        >
          <RotateCcw size={24} strokeWidth={2.8} aria-hidden />
        </button>
      </div>
      <div className={`lalli-said ${hasChoice(track, flyers) ? 'lalli-choice' : ''}`}>
        {phase === 'aim' && !held && (
          <Cast
            {...{ fieldRef, soundEnabled, flyers, portraits, track, who }}
            wasted={now.wasted}
            onPick={(picked) => change({ who: picked })}
          />
        )}
        <p role="status">
          {said && (
            <span className="world-say">
              {ABOUT_GOLD.includes(phase) && said !== ofFriend && <CrateIcon size={26} golden />}
              {said}
            </span>
          )}
        </p>
      </div>
      {over && (
        <div className="lalli-foot" data-testid="lalli-solo-end">
          <div className="flex flex-wrap justify-center gap-3">
            <button
              type="button"
              className={`ui-btn ${phase === 'golden' && next ? '' : 'ui-btn-primary'}`}
              onClick={again}
            >
              <RotateCcw size={22} strokeWidth={3} aria-hidden />
              {text.again}
            </button>
            {next && (
              <button
                type="button"
                className={`ui-btn ${phase === 'golden' ? 'ui-btn-primary' : ''}`}
                onClick={() => onPick(next.id)}
              >
                {text.next}
                <ArrowRight size={22} strokeWidth={3} aria-hidden />
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
