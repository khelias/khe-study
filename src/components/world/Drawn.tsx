import React from 'react';
import type { Act, Strip } from '../../engine/alive';
import { Alive } from './Alive';

interface DrawnProps {
  url: string;
  /** The frames of a living piece. */
  strip?: Strip;
  act?: Act;
  again?: number | undefined;
  className?: string;
  style?: React.CSSProperties;
  onError?: () => void;
  onAnimationEnd?: () => void;
}

/** A drawn piece in its place, living or still. */
export const Drawn: React.FC<DrawnProps> = ({
  url,
  strip,
  act,
  again,
  className = '',
  style,
  onError,
  onAnimationEnd,
}) =>
  strip && strip.frames > 1 ? (
    <Alive
      url={url}
      strip={strip}
      act={act}
      again={again}
      className={className}
      style={style}
      onAnimationEnd={onAnimationEnd}
    />
  ) : (
    <img
      src={url}
      alt=""
      draggable={false}
      onError={onError}
      onAnimationEnd={onAnimationEnd}
      className={`pointer-events-none absolute max-w-none ${className}`}
      style={style}
    />
  );
