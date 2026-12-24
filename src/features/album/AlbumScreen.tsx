/**
 * The album: the path stickers in the order they were earned, each saying where and when it came
 * from, with the rest of the current set as empty places, then every achievement, faint until it is
 * earned; a tap on one says what it takes.
 */

import React, { useState } from 'react';
import { useGameStore } from '../../stores/gameStore';
import { useTranslation } from '../../i18n/useTranslation';
import { useProfileText } from '../../hooks/useProfileText';
import { getLocale } from '../../i18n';
import { ACHIEVEMENTS } from '../../engine/achievements';
import { getAchievementCopy } from '../../utils/achievementCopy';
import { localDay, previousDay } from '../../meta/path';
import { PATH_STICKER_IDS } from '../../meta/stickers';
import { AppModal, AppModalHeader, Page } from '../../components/shared';
import { AchievementSticker, Sticker } from '../../components/stickers/Sticker';
import { breakable, gameTitle, stickerName } from '../menu/gameTitle';

const TILTS = [-4, 3, -2, 4, -3, 2];
const gridClass = 'grid grid-cols-3 gap-x-2 gap-y-5 sm:grid-cols-5';

export const AlbumScreen: React.FC = () => {
  const t = useTranslation();
  const { formatText } = useProfileText();
  const meta = useGameStore((state) => state.activeLearnerProfile.meta);
  const [openId, setOpenId] = useState<string | null>(null);

  // The day the page opened on; a reload after midnight moves it.
  const [today] = useState(() => localDay(Date.now()));
  const when = (earnedAt: number) => {
    const day = localDay(earnedAt);
    if (day === today) return t.album.today;
    if (day === previousDay(today)) return t.album.yesterday;
    return new Date(earnedAt).toLocaleDateString(getLocale(), { day: 'numeric', month: 'long' });
  };

  const set = PATH_STICKER_IDS.length;
  const pathPlaces = Math.max(set, Math.ceil((meta.album.length + 1) / set) * set);
  const earned = new Set(meta.achievements);
  // Earned ones first, each group in the order the achievements are listed.
  const achievements = Object.values(ACHIEVEMENTS).sort(
    (a, b) => Number(earned.has(b.id)) - Number(earned.has(a.id)),
  );
  const open = openId ? ACHIEVEMENTS[openId] : undefined;

  const heading = (title: string, count: number, places: number, id: string) => (
    <div className="mb-3 flex items-baseline justify-between gap-4">
      <h2 id={id} className="ui-heading">
        {formatText(title)}
      </h2>
      <span className="font-bold tabular-nums">
        {count} / {places}
      </span>
    </div>
  );

  return (
    <Page title={formatText(t.album.title)}>
      <section aria-labelledby="album-path" className="mb-9">
        {heading(t.album.pathStickers, meta.album.length, pathPlaces, 'album-path')}
        <ol className={gridClass}>
          {meta.album.map((sticker, index) => (
            <li
              key={`${sticker.earnedAt}-${index}`}
              data-testid="album-sticker"
              className="flex min-w-0 flex-col items-center gap-1.5 text-center"
            >
              <Sticker id={sticker.stickerId} size={92} tilt={TILTS[index % TILTS.length]} />
              <span className="font-bold leading-tight">
                {formatText(stickerName(t, sticker.stickerId))}
              </span>
              <span className="-mt-1 text-sm leading-tight text-ink-2">
                {formatText(`${gameTitle(t, sticker.gameId)}, ${when(sticker.earnedAt)}`)}
              </span>
            </li>
          ))}
          {Array.from({ length: pathPlaces - meta.album.length }, (_, i) => (
            <li key={`empty-${i}`} className="flex justify-center">
              <Sticker id={null} size={92} />
            </li>
          ))}
        </ol>
      </section>

      <section aria-labelledby="album-achievements">
        {heading(
          t.album.achievementStickers,
          achievements.filter(({ id }) => earned.has(id)).length,
          achievements.length,
          'album-achievements',
        )}
        <ul className={gridClass}>
          {achievements.map(({ id, icon }) => (
            <li
              key={id}
              className="min-w-0"
              data-testid={earned.has(id) ? 'album-achievement' : 'album-achievement-ahead'}
            >
              <button
                type="button"
                onClick={() => setOpenId(id)}
                className="flex w-full flex-col items-center gap-1.5 text-center"
              >
                <AchievementSticker icon={icon} size={92} earned={earned.has(id)} />
                <span className="w-full font-bold leading-tight [overflow-wrap:anywhere]">
                  {breakable(t, formatText(getAchievementCopy(t, id).title))}
                </span>
              </button>
            </li>
          ))}
        </ul>
      </section>

      {open && (
        <AppModal labelledBy="achievement-title" onClose={() => setOpenId(null)} size="sm">
          <AppModalHeader
            title={formatText(getAchievementCopy(t, open.id).title)}
            titleId="achievement-title"
            onClose={() => setOpenId(null)}
            closeLabel={formatText(t.common.close)}
          />
          <div className="flex flex-col items-center gap-3 px-5 pb-6 text-center">
            <span className="rounded-full bg-sunken p-1.5">
              <AchievementSticker icon={open.icon} size={120} earned={earned.has(open.id)} />
            </span>
            <p className="text-lg">{formatText(getAchievementCopy(t, open.id).desc)}</p>
            {!earned.has(open.id) && (
              <AchievementProgress {...open.progress(meta.stats)} label={t.achievements.progress} />
            )}
          </div>
        </AppModal>
      )}
    </Page>
  );
};

const AchievementProgress: React.FC<{ current: number; target: number; label: string }> = ({
  current,
  target,
  label,
}) => {
  const done = Math.min(current, target);
  return (
    <div className="flex w-full items-center gap-3">
      <span className="sr-only">{label}</span>
      <span aria-hidden className="h-3 flex-1 overflow-hidden rounded-full bg-rule">
        <span
          className="block h-full rounded-full bg-study"
          style={{ width: `${target > 0 ? (done / target) * 100 : 0}%` }}
        />
      </span>
      <span className="font-bold tabular-nums">
        {done} / {target}
      </span>
    </div>
  );
};
