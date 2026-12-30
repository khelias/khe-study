/** What a cleared track has brought, and the three ways on from it. */
import React from 'react';
import { ArrowRight, Map as MapIcon, RotateCcw } from 'lucide-react';
import { CrateIcon } from './Counter';
import { StarRow } from './StarRow';
import { TRACKS_A_LEVEL } from '../../engine/lallipall';
import { useTranslation } from '../../i18n/useTranslation';
import { fill } from '../../utils/fill';

interface WinCardProps {
  title: string;
  /** None when only a crate was opened. */
  stars: number | null;
  /** Tracks until the crate of the level; null when there is none to wait for. */
  toCrate: number | null;
  /** What the way on is called; null when there is nowhere to go on to. */
  on: string | null;
  onOn: () => void;
  /** Left out where the way on is the only one. */
  onAgain?: () => void;
  onMap?: () => void;
}

export const WinCard: React.FC<WinCardProps> = ({
  title,
  stars,
  toCrate,
  on,
  onOn,
  onAgain,
  onMap,
}) => {
  const words = useTranslation().games.lallipall;
  return (
    <section className="ui-card lalli-card" data-testid="lalli-card" aria-label={title}>
      {stars !== null && <StarRow lit={stars} size={84} className="lalli-won" />}
      <h2 className="ui-title text-center text-balance">{title}</h2>
      {toCrate !== null && (
        <p role="img" aria-label={fill(words.toCrate, { count: toCrate })} className="lalli-pips">
          {Array.from({ length: TRACKS_A_LEVEL }, (_, i) => (
            <i key={i} className={i < TRACKS_A_LEVEL - toCrate ? 'lalli-done' : ''} />
          ))}
          <CrateIcon size={36} />
        </p>
      )}
      <div className="flex w-full items-center justify-center gap-3">
        {onMap && (
          <button
            type="button"
            className="ui-icon-btn shrink-0"
            aria-label={words.map}
            onClick={onMap}
          >
            <MapIcon size={26} strokeWidth={2.6} aria-hidden />
          </button>
        )}
        {onAgain && (
          <button
            type="button"
            className="ui-icon-btn shrink-0"
            aria-label={words.again}
            onClick={onAgain}
          >
            <RotateCcw size={26} strokeWidth={2.6} aria-hidden />
          </button>
        )}
        {on !== null && (
          <button type="button" className="ui-btn ui-btn-primary min-w-0 flex-1" onClick={onOn}>
            {on}
            <ArrowRight size={24} strokeWidth={3} aria-hidden className="shrink-0" />
          </button>
        )}
      </div>
    </section>
  );
};
