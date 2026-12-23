/**
 * A game's place in the lit world (ADR 0008): the lake behind it, slid one stretch per right answer,
 * and a stage of 390 by 640 units that fits any screen. On a wide screen the part the child
 * takes things from (`side`) moves from below the scene to its right.
 */
import React, { useLayoutEffect, useRef, useState } from 'react';
import { Loader2 } from 'lucide-react';
import { useCrossing } from '../../hooks/useCrossing';
import { fitLake, fitStage, SIDE_SHIFT, STAGE } from './fit';
import { BACKGROUND, useWorldPictures } from './pictures';

interface WorldStageProps {
  taskKey: string;
  /** What to do, in the sky between the hint and tip buttons. */
  prompt: React.ReactNode;
  /** The paid hint's button, left of the prompt. */
  hint?: React.ReactNode;
  side: React.ReactNode;
  children: React.ReactNode;
}

export const WorldStage: React.FC<WorldStageProps> = ({
  taskKey,
  prompt,
  hint,
  side,
  children,
}) => {
  const ready = useWorldPictures();
  const { progress, size } = useCrossing();
  const safeRef = useRef<HTMLDivElement>(null);
  const [screen, setScreen] = useState({ width: STAGE.width, height: STAGE.height });
  const [safe, setSafe] = useState({ left: 0, top: 0, ...STAGE });

  useLayoutEffect(() => {
    const element = safeRef.current;
    const world = element?.parentElement;
    if (!element || !world) return;
    const measure = () => {
      if (!element.clientWidth || !element.clientHeight) return;
      setScreen({ width: world.clientWidth, height: world.clientHeight });
      setSafe({
        left: element.offsetLeft,
        top: element.offsetTop,
        width: element.clientWidth,
        height: element.clientHeight,
      });
    };
    measure();
    if (typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  const inSafe = fitStage(safe.width, safe.height);
  const fit = { ...inSafe, left: inSafe.left + safe.left, top: inSafe.top + safe.top };
  const lake = fitLake(screen, fit, size ? progress / size : 0);

  return (
    <div
      data-testid="world-stage"
      data-task={taskKey}
      data-ready={ready}
      className="world absolute inset-0 overflow-clip"
    >
      {!ready ? (
        <Loader2 className="mx-auto mt-20 animate-spin text-ink" size={48} aria-hidden />
      ) : (
        <div
          className="absolute left-0 top-0 origin-top-left"
          style={{
            width: STAGE.width,
            height: STAGE.height,
            transform: `translate(${fit.left}px, ${fit.top}px) scale(${fit.scale})`,
          }}
        >
          <img
            src={BACKGROUND.url}
            alt=""
            draggable={false}
            className="world-lake absolute left-0 max-w-none"
            style={{
              width: lake.width,
              height: lake.height,
              top: lake.top,
              transform: `translateX(${lake.left}px)`,
            }}
          />
          {children}
          <div
            className="absolute left-0 top-0"
            style={
              fit.beside
                ? { transform: `translate(${SIDE_SHIFT.x}px, ${SIDE_SHIFT.y}px)` }
                : undefined
            }
          >
            {side}
          </div>
        </div>
      )}
      {/* Clear of the game bar, a phone's notch and its home bar; the lake behind goes to the edges. */}
      <div
        ref={safeRef}
        className="pointer-events-none absolute bottom-[env(safe-area-inset-bottom)] left-[env(safe-area-inset-left)] right-[env(safe-area-inset-right)] top-[var(--bar,0px)]"
      >
        <div
          className={`absolute right-[68px] text-center ${fit.beside && safe.height < 460 ? 'left-1/2 top-1' : 'left-[68px] top-2 flex min-h-11 flex-col justify-center'}`}
        >
          <div className="world-say mx-auto w-fit rounded-lg px-4 py-1.5">{prompt}</div>
        </div>
        {hint && <div className="pointer-events-auto absolute left-3 top-2">{hint}</div>}
      </div>
    </div>
  );
};
