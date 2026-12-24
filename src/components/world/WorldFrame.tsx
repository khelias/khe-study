/**
 * What every game in the lit world shares (ADR 0008): the picture to the screen's edges, and over it
 * the prompt and the paid hints, clear of the game bar, a phone's notch and its home bar.
 */
import React, { useLayoutEffect, useRef, useState } from 'react';
import { Loader2 } from 'lucide-react';
import { useHeld } from './held';

export interface Room {
  left: number;
  top: number;
  width: number;
  height: number;
}

interface WorldFrameProps {
  taskKey: string;
  ready: boolean;
  /** What to do, between the hint and tip buttons. */
  prompt: React.ReactNode;
  /** What just happened, for a screen reader. */
  status?: string;
  /** The paid hints' buttons, left of the prompt, and how many there are. */
  hint?: React.ReactNode;
  hints?: number;
  /**
   * On a low screen, where the room is on the right: how far from the left the prompt starts. The
   * hints then stand one under the other.
   */
  promptFrom?: (safe: Room) => number | undefined;
  /** On a low screen with its controls on the right: how far from the right edge the prompt ends. */
  promptTo?: (safe: Room) => number | undefined;
  className?: string;
  children: (screen: { width: number; height: number }, safe: Room) => React.ReactNode;
}

const UNMEASURED = { width: 390, height: 640 };

export const WorldFrame: React.FC<WorldFrameProps> = ({
  taskKey,
  ready,
  prompt,
  status,
  hint,
  hints = 1,
  promptFrom,
  promptTo,
  className = '',
  children,
}) => {
  const safeRef = useRef<HTMLDivElement>(null);
  const [screen, setScreen] = useState(UNMEASURED);
  const [safe, setSafe] = useState<Room>({ left: 0, top: 0, ...UNMEASURED });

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

  const from = promptFrom?.(safe);
  return (
    <div
      data-testid="world-stage"
      data-task={taskKey}
      data-ready={ready}
      data-held={useHeld() || undefined}
      className={`world absolute inset-0 overflow-clip ${className}`}
    >
      {ready ? (
        children(screen, safe)
      ) : (
        <Loader2 className="mx-auto mt-20 animate-spin text-ink" size={48} aria-hidden />
      )}
      <div
        ref={safeRef}
        className="pointer-events-none absolute bottom-[env(safe-area-inset-bottom)] left-[env(safe-area-inset-left)] right-[env(safe-area-inset-right)] top-[var(--bar,0px)]"
      >
        <div
          className={`absolute text-center ${from ? 'top-1' : 'top-2 flex min-h-11 flex-col justify-center'}`}
          style={{ left: from ?? 12 + 56 * Math.max(1, hints), right: promptTo?.(safe) ?? 68 }}
        >
          {prompt && (
            <div
              data-testid="world-prompt"
              className="world-say world-prompt mx-auto w-fit rounded-xl px-4 py-1.5 font-bold leading-tight text-ink max-[359px]:px-2 max-[359px]:py-0.5 md:px-6 md:py-2 low:px-3 low:py-1"
            >
              {prompt}
            </div>
          )}
          {status !== undefined && (
            <p role="status" className="sr-only">
              {status}
            </p>
          )}
        </div>
        {hint && (
          <div className={`pointer-events-auto absolute left-3 top-2 ${from ? 'w-14' : ''}`}>
            {hint}
          </div>
        )}
      </div>
    </div>
  );
};
