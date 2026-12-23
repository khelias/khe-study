import React from 'react';
import type { Act } from '../../engine/alive';
import { Alive } from './Alive';

interface DrawnProps {
  url: string;
  /** More than one for a living piece, whose frames lie side by side. */
  frames?: number;
  act?: Act;
  className?: string;
  style?: React.CSSProperties;
  onError?: () => void;
  onAnimationEnd?: () => void;
}

/** A drawn piece in its place, living or still. */
export const Drawn: React.FC<DrawnProps> = ({
  url,
  frames = 1,
  act,
  className = '',
  style,
  onError,
  onAnimationEnd,
}) =>
  frames > 1 ? (
    <Alive
      url={url}
      frames={frames}
      act={act}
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
