/** The album's stickers: a path animal or an achievement's badge, cut out on a white round. */
import React from 'react';
import type { PathStickerId } from '../../meta/stickers';
import { Picture } from '../pictures/Picture';
import { STICKER_PICTURES } from './pictures';

interface StickerProps {
  /** Null, or an id this version does not know, is an empty place. */
  id: string | null;
  size?: number;
  /** A small tilt, as if stuck on by hand. */
  tilt?: number;
}

export const Sticker: React.FC<StickerProps> = ({ id, size = 92, tilt = 0 }) => {
  const picture = id ? STICKER_PICTURES[id as PathStickerId] : undefined;
  if (!picture) {
    return (
      <span
        aria-hidden
        className="inline-block shrink-0 rounded-full border-2 border-dashed border-rule-strong bg-white/40"
        style={{ width: size, height: size }}
      />
    );
  }
  return <Round picture={picture} size={size} tilt={tilt} />;
};

/** An achievement's sticker, in a sun-yellow rim; one not earned yet is faint. */
export const AchievementSticker: React.FC<{ icon: string; size?: number; earned?: boolean }> = ({
  icon,
  size = 92,
  earned = true,
}) => <Round picture={icon} size={size} rim earned={earned} />;

const Round: React.FC<{
  picture: string;
  size: number;
  tilt?: number;
  rim?: boolean;
  earned?: boolean;
}> = ({ picture, size, tilt = 0, rim = false, earned = true }) => (
  <span
    aria-hidden
    data-earned={earned}
    className={`inline-flex shrink-0 items-center justify-center rounded-full ${earned ? 'bg-surface' : 'bg-white/40'} ${rim && earned ? 'border-4 border-sun' : ''}`}
    style={{ width: size, height: size, rotate: `${tilt}deg` }}
  >
    <Picture of={picture} size={size * 0.68} className={earned ? '' : 'opacity-35 grayscale'} />
  </span>
);
