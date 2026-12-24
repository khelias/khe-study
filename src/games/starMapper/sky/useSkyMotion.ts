/** The camera and what moves it: a drag, the throw it ends in, and a glide to a place. */
import { useRef } from 'react';
import { wrap360, yawDelta, type Camera } from './astro';
import { turned } from './stage';

/** How fast a thrown sky stops, in ms. */
const STOPS = 250;
const REST = { yaw: 0, pitch: 0 };

/** `still`: it neither glides nor goes on by itself. */
export function useSkyMotion(still: boolean) {
  const cameraRef = useRef<Camera>({ yaw: 0, pitch: 14, fov: 60 });
  const goalRef = useRef<{ to: Camera; ms: number } | null>(null);
  const throwRef = useRef(REST);

  const stop = () => {
    goalRef.current = null;
    throwRef.current = REST;
  };
  /** Where the camera is going, or stands. */
  const bound = () => goalRef.current?.to ?? cameraRef.current;
  return {
    cameraRef,
    stop,
    bound,
    glides: () => goalRef.current !== null,
    /** There at once, so that a hand on the sky does not stop it half-way. */
    land: () => {
      cameraRef.current = bound();
      stop();
    },
    /** To a camera at once, or the slower the larger `ms` is. */
    goTo: (to: Camera, ms = 0) => {
      stop();
      if (still || ms === 0) cameraRef.current = to;
      else goalRef.current = { to, ms };
    },
    /** By this many degrees, which took so many ms. */
    turn: (yaw: number, pitch: number, ms = Infinity) => {
      goalRef.current = null;
      cameraRef.current = turned(cameraRef.current, yaw, pitch);
      throwRef.current = { yaw: yaw / ms, pitch: pitch / ms };
    },
    /** What `ms` brings by themselves; a held sky does not go on. */
    step: (ms: number, held: boolean) => {
      const goal = goalRef.current;
      const { yaw, pitch, fov } = cameraRef.current;
      if (goal) {
        const k = 1 - Math.exp(-ms / goal.ms);
        cameraRef.current = {
          yaw: wrap360(yaw + yawDelta(yaw, goal.to.yaw) * k),
          pitch: pitch + (goal.to.pitch - pitch) * k,
          fov: fov + (goal.to.fov - fov) * k,
        };
        return;
      }
      const thrown = throwRef.current;
      if (held || still || Math.abs(thrown.yaw) + Math.abs(thrown.pitch) < 0.0005) return;
      cameraRef.current = turned(cameraRef.current, thrown.yaw * ms, thrown.pitch * ms);
      const left = Math.exp(-ms / STOPS);
      throwRef.current = { yaw: thrown.yaw * left, pitch: thrown.pitch * left };
    },
  };
}
