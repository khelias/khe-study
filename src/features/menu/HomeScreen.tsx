/**
 * Home: today's path as three places in the lit world, each with its game's thing on it, and the
 * ways to everything else (ADR 0009). A done round leaves its sticker on its place.
 */
import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useGameStore } from '../../stores/gameStore';
import { useGameAudio } from '../../hooks/useGameAudio';
import { useProfileText } from '../../hooks/useProfileText';
import { useTranslation } from '../../i18n/useTranslation';
import { menuObject } from '../../games/menuObject';
import { nextSlot, streakOn } from '../../meta/path';
import { PLACES } from '../../components/scenes/fit';
import { Scene, Standing } from '../../components/scenes/Scene';
import { Flame } from '../../components/pictures/Picture';
import { Thing } from '../../components/pictures/Thing';
import { Sticker } from '../../components/stickers/Sticker';
import { pathRoundUrl } from '../../utils/gameSlug';
import { ShopModal } from '../modals/ShopModal';
import { StageDialog } from './StageDialog';
import { focusTopic } from './focusTopic';
import { gameTitle, streakText, learnerName } from './gameTitle';
import { LearnerDialog } from './LearnerDialog';
import { PathPin, type SlotState } from './PathPin';

/** The raft carries more than a stump does, and stands nearer. */
const THING_SIZES = [138, 112, 104];

/** Whose school was asked since the app was opened: closed without an answer, the question waits for the next start. */
let askedOf: ReadonlySet<string> = new Set();
const rememberAsked = (learnerId: string) => (askedOf = new Set([...askedOf, learnerId]));

export const HomeScreen: React.FC = () => {
  const navigate = useNavigate();
  const t = useTranslation();
  const { formatText } = useProfileText();
  const meta = useGameStore((state) => state.activeLearnerProfile.meta);
  const name = useGameStore((state) => state.activeLearnerProfile.displayName);
  const learnerId = useGameStore((state) => state.activeLearnerId);
  const ensureTodayPath = useGameStore((state) => state.ensureTodayPath);
  const { playClick } = useGameAudio(useGameStore((state) => state.soundEnabled));
  const [open, setOpen] = useState<'shop' | 'learner' | null>(null);
  const stageless = useGameStore((state) => state.activeLearnerProfile.schoolStage === undefined);
  const [stageAsked, setStageAsked] = useState(askedOf);

  useEffect(() => {
    ensureTodayPath();
    // An installed app resumed the next morning keeps its home mounted.
    const refresh = () => {
      if (document.visibilityState === 'visible') ensureTodayPath();
    };
    document.addEventListener('visibilitychange', refresh);
    return () => document.removeEventListener('visibilitychange', refresh);
  }, [ensureTodayPath, learnerId]);

  const { path } = meta;
  const next = path ? nextSlot(path) : null;
  const streak = path ? streakOn(meta, path.day) : 0;
  const titleOf = (gameId: string) => formatText(gameTitle(t, gameId));
  const play = (slot: number, gameId: string) => {
    playClick();
    void navigate(pathRoundUrl(gameId, slot));
  };
  const show = (what: 'shop' | 'learner') => {
    playClick();
    setOpen(what);
  };

  const pill =
    'flex h-12 min-w-0 items-center gap-1.5 rounded-full bg-surface px-4 text-lg font-bold tabular-nums';

  return (
    <div className="relative h-full overflow-hidden">
      <Scene name="home">
        {path && (
          <ol aria-label={formatText(t.path.title)}>
            {path.slots.map((slot, index) => {
              const place = PLACES.home[index];
              if (!place) return null;
              const state: SlotState =
                slot.stickerId !== null ? 'done' : index === next ? 'next' : 'later';
              const size = THING_SIZES[index] ?? 104;
              const label = formatText(
                (state === 'done' ? t.path.roundDone : t.path.round).replace(
                  '{n}',
                  String(index + 1),
                ),
              );
              return (
                <li
                  key={index}
                  data-testid={`path-slot-${index}`}
                  data-state={state}
                  aria-label={`${label}: ${titleOf(slot.gameId)}`}
                >
                  {state === 'done' ? (
                    <span
                      className="absolute -translate-x-1/2 -translate-y-full"
                      style={{ left: place.x, top: place.y + 8 }}
                    >
                      <Sticker id={slot.stickerId} size={size * 0.6} tilt={[-5, 4, -3][index]} />
                    </span>
                  ) : (
                    <Standing place={place} thing={menuObject(slot.gameId)} size={size} />
                  )}
                  <span
                    className="absolute -translate-x-1/2 -translate-y-full"
                    style={{ left: place.x, top: place.y - size * 0.66 }}
                  >
                    <PathPin n={index + 1} state={state} />
                  </span>
                  {/* The thing and its number for a finger; everyone else has the button below. */}
                  {state === 'next' && (
                    <button
                      type="button"
                      tabIndex={-1}
                      aria-hidden
                      data-testid="path-next"
                      onClick={() => play(index, slot.gameId)}
                      className="absolute"
                      style={{
                        left: place.x - size / 2,
                        top: place.y - size * 0.66 - 52,
                        width: size,
                        height: size + 52,
                      }}
                    />
                  )}
                </li>
              );
            })}
          </ol>
        )}
      </Scene>

      <div className="pointer-events-none absolute inset-0 mx-auto flex max-w-5xl flex-col justify-between pb-[max(1.25rem,env(safe-area-inset-bottom))] pl-[max(1rem,env(safe-area-inset-left))] pr-[max(1rem,env(safe-area-inset-right))] pt-[max(0.875rem,env(safe-area-inset-top))] [&>*>*]:pointer-events-auto">
        <div>
          <div data-home-bar className="flex justify-end gap-2">
            {streak > 0 && (
              <span data-testid="path-streak" className={pill}>
                <Flame />
                <span aria-hidden>{streak}</span>
                <span className="sr-only">{formatText(streakText(t, streak))}</span>
              </span>
            )}
            <button
              type="button"
              onClick={() => show('shop')}
              aria-label={t.shop.starsBadge.replace('{value}', String(meta.stars))}
              className={pill}
            >
              <Thing name="star-gold" size={30} className="-my-1 -ml-1.5" />
              {meta.stars}
            </button>
            <button
              type="button"
              data-testid="learner-chip"
              onClick={() => show('learner')}
              className={pill}
            >
              <span className="truncate">{learnerName(t, name)}</span>
            </button>
          </div>
          <h1 className="ui-title ui-title-cut squat:sr-only mt-3 max-w-[60%]">
            {formatText(path && next === null ? t.path.dayDone : t.path.title)}
          </h1>
          {meta.focus && (
            <p
              data-testid="path-focus"
              className="squat:ml-auto mt-2 w-fit rounded-full bg-surface px-4 py-1.5 font-bold leading-snug"
            >
              {formatText(t.path.focusLine.replace('{topic}', focusTopic(t, meta.focus)))}
            </p>
          )}
        </div>

        <div className="mx-auto flex w-full max-w-md flex-col gap-2.5 low:mx-0 low:w-[284px] low:self-end">
          {path && next !== null && (
            <button
              type="button"
              onClick={() => play(next, path.slots[next]!.gameId)}
              aria-label={formatText(
                t.path.playGame.replace('{game}', titleOf(path.slots[next]!.gameId)),
              )}
              className="ui-btn ui-btn-primary min-h-16 w-full text-[27px]"
            >
              {formatText(t.path.play)}
            </button>
          )}
          <div className="flex gap-2.5">
            <Link
              to="/choose"
              onClick={playClick}
              className={`ui-btn flex-1 whitespace-nowrap px-2 ${path && next === null ? 'ui-btn-primary' : ''}`}
            >
              {formatText(t.home.choose)}
            </Link>
            <Link to="/album" onClick={playClick} className="ui-btn flex-1 whitespace-nowrap px-2">
              {formatText(t.album.title)}
            </Link>
          </div>
        </div>
      </div>

      {open === 'shop' && <ShopModal onClose={() => setOpen(null)} />}
      {open === 'learner' && <LearnerDialog onClose={() => setOpen(null)} />}
      {!open && stageless && !stageAsked.has(learnerId) && (
        <StageDialog onClose={() => setStageAsked(rememberAsked(learnerId))} />
      )}
    </div>
  );
};
