/**
 * Tähistaevas in the lit world (ADR 0008), under tonight's real sky (ADR 0007): a figure stands over the
 * camp and the child turns the sky until its stars fit, or looks for it by its pattern.
 */
import React, { useLayoutEffect, useMemo, useRef, useState } from 'react';
import { Lightbulb, Sparkles } from 'lucide-react';
import { Drawn } from '../../components/world/Drawn';
import { HandOver } from '../../components/world/HandOver';
import { WorldFrame } from '../../components/world/WorldFrame';
import { getPackItems } from '../../curriculum';
import { ASTRONOMY_VISIBLE_FROM_ESTONIA_PACK } from '../../curriculum/packs/astronomy/visibleFromEstonia';
import { stripOf } from '../../engine/alive';
import { useMediaQuery } from '../../hooks/useMediaQuery';
import { useProfileText } from '../../hooks/useProfileText';
import { useTranslation } from '../../i18n/useTranslation';
import type { Constellation, StarMapperProblem } from '../../types/game';
import { fill } from '../../utils/fill';
import type { GameViewProps } from '../registry';
import { Card, type Told } from './Card';
import { MySky } from './MySky';
import { Pattern } from './Pattern';
import { CAMP, OWL, STAR_PICTURES } from './pictures';
import { applyMat3, equatorialVector, skyMatrix, type Vec3 } from './sky/astro';
import { SkyCanvas } from './sky/SkyCanvas';
import { layStage, type Stage } from './sky/stage';
import { pixelScale } from '../../utils/pixelScale';
import { treasureById, TREASURES } from './treasures';
import { useStars, type Stars } from './useStars';

interface StarMapperViewProps extends Omit<GameViewProps, 'problem'> {
  problem: StarMapperProblem;
}

export const StarMapperView: React.FC<StarMapperViewProps> = ({
  problem,
  onAnswer,
  soundEnabled,
  paused = false,
}) => {
  const t = useTranslation();
  const text = t.starMapper;
  const { formatText } = useProfileText();
  const still = useMediaQuery('(prefers-reduced-motion: reduce)');
  const ready = STAR_PICTURES.useReady();
  const [webgl, setWebgl] = useState<'loading' | 'ready' | 'failed'>('loading');
  const pack = useMemo(
    () => getPackItems<Constellation>(ASTRONOMY_VISIBLE_FROM_ESTONIA_PACK.id),
    [],
  );
  const texts: Record<string, Omit<Told, 'when' | 'source'>> = text.constellations;
  const nameOf = (id: string) => texts[id]?.name ?? id;

  const stars = useStars(problem, {
    ready,
    still,
    soundEnabled,
    onAnswer,
    pack,
    drawnStars: webgl !== 'ready',
  });
  const { now, task, figures, known, makeRoom } = stars;
  const { phase, turn, sky, treasure } = now;

  const surfaceRef = useRef<HTMLDivElement>(null);
  const cardRef = useRef<HTMLElement>(null);
  /** A figure at home stands in what its card leaves free: above it, or left of it on a low screen. */
  useLayoutEffect(() => {
    const card = cardRef.current;
    const surface = surfaceRef.current;
    if (!card || !surface) return;
    const measure = () => makeRoom(card, surface);
    measure();
    if (typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver(measure);
    observer.observe(card);
    observer.observe(surface);
    return () => observer.disconnect();
  }, [makeRoom, phase, sky]);

  const told = (id: string): Told => {
    const item = pack.find((one) => one.id === id)!;
    return {
      ...texts[id]!,
      when: fill(text.bestSeen, { month: text.months[item.bestEvening.month - 1]! }),
      source: item.folkSource && fill(text.source, { title: item.folkSource.title }),
    };
  };
  const toldTreasure = (id: string): Told => {
    const source = treasureById(id)?.folkSource;
    return {
      ...(text.treasures as Record<string, Told>)[id]!,
      source: source && fill(text.source, { title: source.title }),
    };
  };
  const labels = { book: text.book, next: text.next, close: text.close };

  const name = nameOf(task.constellation.id);
  const finds = task.kind === 'find';
  const looking = !sky && (phase === 'rise' || phase === 'seek');
  const said = saying(now, finds, name, nameOf, text);

  return (
    <WorldFrame
      taskKey={`${problem.uid}-${turn}`}
      ready={ready}
      className="night"
      status={formatText(said)}
      prompt={
        looking && finds && !treasure ? (
          <div className="flex items-center gap-3 text-left max-[359px]:gap-1.5">
            <Pattern
              figure={now.wrong ? figures.get(now.wrong)! : stars.figure}
              dotsOnly={!now.wrong && stars.bare}
              className="h-16 w-16 flex-none max-[359px]:h-12 max-[359px]:w-12 low:h-11 low:w-11"
            />
            <p className="text-balance">{formatText(said)}</p>
          </div>
        ) : null
      }
      hint={
        looking &&
        !treasure && (
          <button
            type="button"
            data-testid="star-lamp"
            aria-label={text.lamp}
            disabled={now.helped}
            onClick={stars.help}
            className="ui-icon-btn"
          >
            <Lightbulb size={26} strokeWidth={2.5} fill="var(--sun)" aria-hidden />
          </button>
        )
      }
    >
      {(screen, safe) => {
        const stage = layStage(screen.width, screen.height, safe.top);
        const scale = pixelScale(screen.width, screen.height);
        return (
          <HandOver layout={stage} layoutRef={stars.stageRef}>
            <div
              ref={surfaceRef}
              role="application"
              aria-label={text.sky}
              tabIndex={0}
              data-testid="star-sky"
              data-phase={sky ? 'sky' : phase}
              className="absolute inset-0 touch-none overflow-hidden"
              {...stars.bind}
            >
              <SkyCanvas
                cameraRef={stars.cameraRef}
                sceneUtcRef={stars.sceneUtcRef}
                stageRef={stars.stageRef}
                paused={paused}
                reducedMotion={still}
                onFrame={stars.frame}
                onStatus={setWebgl}
              />
              <Camp
                stage={stage}
                campRef={stars.campRef}
                sings={phase === 'home' || phase === 'fit'}
              />
              <canvas
                ref={stars.canvasRef}
                aria-hidden
                width={Math.round(stage.width * scale)}
                height={Math.round(stage.height * scale)}
                className="pointer-events-none absolute inset-0 h-full w-full"
              />
              {looking &&
                finds &&
                problem.others.map(({ id }) => (
                  <Pinned
                    key={id}
                    id={id}
                    v={figures.get(id)!.centre}
                    pinned={stars.pinned}
                    label={nameOf(id)}
                    // A finger picks in the sky itself, where it may also begin to turn it.
                    className="pointer-events-none h-11 w-11 rounded-full"
                    onPress={() => stars.pick(figures.get(id)!)}
                  />
                ))}
              {phase === 'seek' && !finds && !sky && (
                <Treasures
                  utcMs={problem.sceneUtc}
                  pinned={stars.pinned}
                  label={text.treasure}
                  onOpen={stars.openTreasure}
                />
              )}
            </div>
            {looking && !treasure && known.length > 0 && (
              <button
                type="button"
                data-testid="star-my-sky"
                aria-label={text.mySky}
                onClick={stars.openMySky}
                className="ui-icon-btn star-corner absolute z-10 h-13 w-13"
              >
                <Sparkles size={26} strokeWidth={2.5} aria-hidden />
              </button>
            )}
            {!sky && phase === 'home' && (
              <Card
                key={turn}
                ref={cardRef}
                told={told(task.constellation.id)}
                labels={labels}
                onNext={stars.next}
              />
            )}
            {!sky && treasure && (
              <Card told={toldTreasure(treasure)} labels={labels} onClose={stars.closeTreasure} />
            )}
            {sky?.shown && (
              <Card
                key={sky.shown}
                ref={cardRef}
                told={told(sky.shown)}
                labels={labels}
                onClose={stars.closeCard}
              />
            )}
            {sky && !sky.shown && (
              <MySky
                pack={pack}
                known={known}
                found={stars.found}
                nameOf={nameOf}
                labels={{ title: text.mySky, close: text.close }}
                onLook={stars.lookAt}
                onClose={stars.closeSky}
              />
            )}
          </HandOver>
        );
      }}
    </WorldFrame>
  );
};

/** What the task is or what happened; a carried figure's is only read out. */
function saying(
  { phase, wrong, sky, misses }: Stars,
  finds: boolean,
  name: string,
  nameOf: (id: string) => string,
  text: ReturnType<typeof useTranslation>['starMapper'],
): string {
  if (sky) return text.mySky;
  if (phase === 'fit' || phase === 'home') return fill(text.isHome, { name });
  if (wrong) return fill(text.itIs, { name: nameOf(wrong) });
  if (finds) return fill(text.whereIs, { name });
  return misses > 0 ? '' : fill(text.bring, { name });
}

/** The ground stays under the child while the sky turns; it only slides as the child looks up. */
const Camp: React.FC<{
  stage: Stage;
  campRef: React.RefObject<HTMLDivElement | null>;
  sings: boolean;
}> = ({ stage: { width, height }, campRef, sings }) => {
  const scale = Math.max(width / CAMP.width, Math.min(0.9, Math.max(0.45, height / 1100)));
  const [left = 0, , wide = 0, high = 0]: readonly number[] = OWL.box;
  // The owl is drawn 230 units to a Blender unit, and stands as high as the camp says one is there.
  const owl = CAMP.owl.size / 230;
  return (
    <div
      ref={campRef}
      aria-hidden
      className="pointer-events-none absolute left-1/2 top-0 will-change-transform"
    >
      <div className="star-camp absolute" style={{ scale }}>
        <img
          src={CAMP.url}
          alt=""
          draggable={false}
          className="absolute max-w-none"
          style={{
            width: CAMP.width,
            height: CAMP.height,
            left: -CAMP.width / 2,
            top: -CAMP.horizon,
          }}
        />
        <div
          className="star-ground absolute"
          style={{
            width: CAMP.width * 2,
            left: -CAMP.width,
            top: CAMP.height - CAMP.horizon - 140,
          }}
        />
        <Drawn
          url={OWL.url}
          strip={stripOf(OWL.box)}
          act={sings ? 'sing' : 'idle'}
          style={{
            left: CAMP.owl.x + left * owl,
            top: CAMP.owl.y - CAMP.horizon - high * owl,
            width: wide * owl,
            height: high * owl,
          }}
        />
        <span
          className="star-fire absolute"
          style={{ left: CAMP.fire.x, top: CAMP.fire.y - CAMP.horizon }}
        />
      </div>
    </div>
  );
};

interface PinnedProps {
  id: string;
  v: Vec3;
  pinned: ReturnType<typeof useStars>['pinned'];
  label: string;
  className?: string;
  onPress: () => void;
  children?: React.ReactNode;
}

/** A button that stands on something in the sky; the game loop keeps it there. */
const Pinned: React.FC<PinnedProps> = ({ id, v, pinned, label, className, onPress, children }) => {
  const button = useRef<HTMLButtonElement>(null);
  useLayoutEffect(() => {
    const places = pinned.current;
    if (button.current) places.set(id, { element: button.current, v });
    return () => {
      places.delete(id);
    };
  }, [id, pinned, v]);
  return (
    <button
      ref={button}
      type="button"
      aria-label={label}
      data-pinned={id}
      onClick={onPress}
      className={`invisible absolute left-0 top-0 ${className ?? ''}`}
    >
      {children}
    </button>
  );
};

const Treasures: React.FC<{
  utcMs: number;
  pinned: PinnedProps['pinned'];
  label: string;
  onOpen: (id: string) => void;
}> = ({ utcMs, pinned, label, onOpen }) => {
  const places = useMemo(() => {
    const matrix = skyMatrix(utcMs);
    return TREASURES.map(({ id, ra, dec }) => ({
      id,
      v: applyMat3(matrix, equatorialVector(ra, dec)),
    }));
  }, [utcMs]);
  return places.map(({ id, v }) => (
    <Pinned
      key={id}
      id={id}
      v={v}
      pinned={pinned}
      label={label}
      className="grid h-12 w-12 place-items-center"
      onPress={() => onOpen(id)}
    >
      <svg viewBox="0 0 24 24" aria-hidden className="star-treasure h-7 w-7">
        <path d="M12 1 L14.4 9.6 L23 12 L14.4 14.4 L12 23 L9.6 14.4 L1 12 L9.6 9.6 Z" />
      </svg>
    </Pinned>
  ));
};
