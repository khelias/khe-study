/** Minu taevas: the figures found stand in the sky, and a shelf of them all; a tap goes to one. */
import React from 'react';
import { X } from 'lucide-react';
import type { Constellation } from '../../types/game';
import { Pattern } from './Pattern';
import { figurePicture, type FigurePicture } from './pictures';
import type { SkyFigure } from './sky/figure';

interface MySkyProps {
  pack: readonly Constellation[];
  known: readonly Constellation[];
  /** The same, as they stand in the sky. */
  found: readonly SkyFigure[];
  nameOf: (id: string) => string;
  labels: { title: string; close: string };
  onLook: (one: Constellation) => void;
  onClose: () => void;
}

export const MySky: React.FC<MySkyProps> = ({
  pack,
  known,
  found,
  nameOf,
  labels,
  onLook,
  onClose,
}) => (
  <section
    data-testid="star-shelf"
    aria-label={labels.title}
    className="star-shelf world-say absolute z-10 flex items-center gap-2 p-2"
  >
    <ul className="flex min-w-0 flex-1 items-center gap-2 overflow-x-auto overscroll-x-contain p-1">
      {known.map((one, i) => {
        const picture = figurePicture(one.id);
        return (
          <li key={one.id} className="flex-none">
            <button
              type="button"
              aria-label={nameOf(one.id)}
              onClick={() => onLook(one)}
              className="star-tile grid h-16 w-16 place-items-center overflow-hidden rounded-xl md:h-20 md:w-20"
            >
              {picture ? (
                <Portrait picture={picture} />
              ) : (
                <Pattern figure={found[i]!} className="h-full w-full" />
              )}
            </button>
          </li>
        );
      })}
    </ul>
    <p className="flex-none px-1 text-lg font-bold tabular-nums">
      {known.length}/{pack.length}
    </p>
    <button
      type="button"
      data-testid="star-shelf-close"
      aria-label={labels.close}
      onClick={onClose}
      className="ui-icon-btn star-sign h-13 w-13 flex-none"
    >
      <X size={28} strokeWidth={3} aria-hidden />
    </button>
  </section>
);

/** The first frame of the figure's picture. */
const Portrait: React.FC<{ picture: FigurePicture }> = ({ picture }) => {
  const [, , width, height, frames] = picture.place;
  return (
    <span
      aria-hidden
      className="block max-h-[88%] max-w-[88%]"
      style={{
        aspectRatio: `${width} / ${height}`,
        [width > height ? 'width' : 'height']: '88%',
        backgroundImage: `url(${picture.url})`,
        backgroundSize: `${frames * 100}% 100%`,
      }}
    />
  );
};
