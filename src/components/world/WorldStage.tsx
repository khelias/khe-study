/**
 * A game's place on the lake (ADR 0008): the lake behind it, slid one stretch per right answer,
 * and a stage of 390 by 640 units that fits any screen. On a wide screen the part the child
 * takes things from (`side`) moves from below the scene to its right.
 */
import React from 'react';
import { useCrossing } from '../../hooks/useCrossing';
import { fitLake, fitStage, LOW_HEIGHT, SIDE_SHIFT, STAGE } from './fit';
import { BACKGROUND, WORLD } from './pictures';
import { WorldFrame } from './WorldFrame';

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
  const ready = WORLD.useReady();
  const { progress, size } = useCrossing();

  return (
    <WorldFrame
      taskKey={taskKey}
      ready={ready}
      prompt={prompt}
      hint={hint}
      promptFrom={(safe) =>
        safe.height < LOW_HEIGHT && fitStage(safe.width, safe.height).beside
          ? safe.width / 2
          : undefined
      }
    >
      {(screen, safe) => {
        const inSafe = fitStage(safe.width, safe.height);
        const fit = { ...inSafe, left: inSafe.left + safe.left, top: inSafe.top + safe.top };
        const lake = fitLake(screen, fit, size ? progress / size : 0);
        return (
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
        );
      }}
    </WorldFrame>
  );
};
