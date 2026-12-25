import React, { useEffect, useRef, useState } from 'react';
import type { SkyRenderer } from './SkyRenderer';
import type { Camera } from './astro';
import { pixelScale } from '../../../utils/pixelScale';
import { noteWebgl } from '../../../utils/webgl';
import type { Stage } from './stage';

interface SkyCanvasProps {
  cameraRef: React.RefObject<Camera>;
  sceneUtcRef: React.RefObject<number>;
  /** Says where on the screen the camera looks. */
  stageRef: React.RefObject<Stage | null>;
  paused: boolean;
  reducedMotion: boolean;
  /** Called every frame the sky runs, before it is drawn: it moves the camera. */
  onFrame: (timeMs: number) => void;
  onStatus?: (status: 'loading' | 'ready' | 'failed') => void;
}

/**
 * Loads the WebGL sky in its own chunk and runs the frame loop. Without WebGL,
 * or until the chunk arrives, the plain gradient below shows through and the
 * layer over it draws the stars.
 */
export const SkyCanvas: React.FC<SkyCanvasProps> = ({
  cameraRef,
  sceneUtcRef,
  stageRef,
  paused,
  reducedMotion,
  onFrame,
  onStatus,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const rendererRef = useRef<SkyRenderer | null>(null);
  const pausedRef = useRef(paused);
  const onFrameRef = useRef(onFrame);
  const [webgl, setWebgl] = useState<'loading' | 'ready' | 'failed'>('loading');

  useEffect(() => {
    pausedRef.current = paused;
    onFrameRef.current = onFrame;
  });

  useEffect(() => {
    rendererRef.current?.setReducedMotion(reducedMotion);
  }, [reducedMotion, webgl]);

  useEffect(() => {
    onStatus?.(webgl);
  }, [onStatus, webgl]);

  useEffect(() => {
    const container = containerRef.current;
    const canvas = canvasRef.current;
    if (!container || !canvas) return;
    let cancelled = false;
    let raf = 0;

    const resize = () => {
      const width = container.clientWidth;
      const height = container.clientHeight;
      rendererRef.current?.setSize(width, height, pixelScale(width, height));
    };
    resize();
    const observer = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(resize);
    observer?.observe(container);
    // A phone drops the GL context in the background; the layer over it then draws the stars.
    const onContextLost = () => setWebgl('failed');
    canvas.addEventListener('webglcontextlost', onContextLost);

    import('./SkyRenderer')
      .then(({ createSkyRenderer }) => {
        if (cancelled) return;
        const renderer = createSkyRenderer(canvas);
        noteWebgl(renderer !== null);
        if (!renderer) {
          setWebgl('failed');
          return;
        }
        rendererRef.current = renderer;
        resize();
        setWebgl('ready');
      })
      .catch(() => {
        if (!cancelled) setWebgl('failed');
      });

    const loop = (time: number) => {
      raf = requestAnimationFrame(loop);
      if (pausedRef.current || document.hidden) return;
      onFrameRef.current(time);
      const camera = cameraRef.current;
      if (camera) {
        rendererRef.current?.render(
          camera,
          sceneUtcRef.current ?? 0,
          time / 1000,
          stageRef.current?.middle ?? 0,
        );
      }
    };
    raf = requestAnimationFrame(loop);

    return () => {
      cancelled = true;
      cancelAnimationFrame(raf);
      observer?.disconnect();
      canvas.removeEventListener('webglcontextlost', onContextLost);
      rendererRef.current?.dispose();
      rendererRef.current = null;
    };
  }, [cameraRef, sceneUtcRef, stageRef]);

  return (
    <div ref={containerRef} className="night-sky absolute inset-0" data-webgl={webgl}>
      <canvas
        ref={canvasRef}
        className={`absolute inset-0 h-full w-full ${webgl === 'ready' ? '' : 'invisible'}`}
        aria-hidden
      />
    </div>
  );
};
