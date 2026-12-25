/** All the hats there are, one at a time on his head; those not won yet are dark shapes. */
import React, { useEffect, useRef, useState } from 'react';
import { Lock } from 'lucide-react';
import { SignButton } from '../../components/shared';
import { playSound } from '../../engine/audio';
import { hasHat, HATS, hatsWon, tracksTo, withHat } from '../../engine/lallipall';
import { useTranslation } from '../../i18n/useTranslation';
import { useGameStore } from '../../stores/gameStore';
import { fill } from '../../utils/fill';
import { useAct, type OnField } from './act';

export const Hats: React.FC<OnField & { onQuit: () => void }> = ({
  fieldRef,
  actRef,
  made,
  soundEnabled,
  onQuit,
}) => {
  const text = useTranslation().games.lallipall;
  const ball = useGameStore((state) => state.activeLearnerProfile.ball);
  const changeBall = useGameStore((state) => state.changeBall);
  const [at, setAt] = useState(() => HATS.indexOf(ball.hat));
  const footRef = useRef<HTMLDivElement>(null);
  const hat = HATS[at]!;
  const his = hasHat(ball, hat);
  const more = tracksTo(ball, hat);
  useAct(actRef, {});

  useEffect(() => {
    const field = fieldRef.current;
    field?.clear('bog');
    field?.jumper(null);
    // He fills what the foot of the page leaves free.
    const foot = footRef.current;
    const page = foot?.offsetParent;
    if (!field || !foot || !page) return;
    const fit = () => {
      // On a low screen the foot is beside him, from the top down.
      const beside = foot.offsetTop === 0;
      field.leave(
        beside
          ? { left: 0, top: 0.06, width: foot.offsetLeft / page.clientWidth, height: 0.9 }
          : { left: 0, top: 0.08, width: 1, height: foot.offsetTop / page.clientHeight - 0.1 },
      );
    };
    fit();
    const observer = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(fit);
    observer?.observe(page);
    return () => {
      observer?.disconnect();
      field.leave(null);
    };
  }, [fieldRef, made]);
  useEffect(() => {
    fieldRef.current?.wear(hat, his);
    fieldRef.current?.setMood(his ? 'waits' : 'curious');
  }, [fieldRef, made, hat, his]);

  const turn = (by: number) => {
    const next = (at + by + HATS.length) % HATS.length;
    setAt(next);
    playSound('take', soundEnabled);
    fieldRef.current?.bounce();
    changeBall((one) => withHat(one, HATS[next]!));
  };
  return (
    <div ref={footRef} className="lalli-foot" data-testid="lalli-hats">
      <p className="ui-pill text-base">
        {fill(text.hatsWon, { count: hatsWon(ball), all: HATS.length - 1 })}
      </p>
      <div aria-live="polite" className="flex min-h-18 flex-col items-center gap-1 text-center">
        <h2 className="ui-title ui-title-cut">{text.hat[hat]}</h2>
        {!his && (
          <p className="ui-pill gap-2 text-base">
            <Lock size={20} strokeWidth={3} aria-hidden />
            {more === 1 ? text.until_one : fill(text.until_other, { count: more })}
          </p>
        )}
      </div>
      <div className="flex items-center justify-center gap-4">
        <SignButton sign="before" size={60} label={text.before} onClick={() => turn(-1)} />
        <button
          type="button"
          className={`ui-btn min-w-40 ${his ? 'ui-btn-primary' : ''}`}
          onClick={() => {
            playSound('tap', soundEnabled);
            onQuit();
          }}
        >
          {text.done}
        </button>
        <SignButton sign="after" size={60} label={text.after} onClick={() => turn(1)} />
      </div>
    </div>
  );
};
