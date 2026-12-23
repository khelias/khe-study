import React, { useState } from 'react';
import type { Act } from '../../engine/alive';
import { Drawn } from './Drawn';
import { MARKS, pictureUrl, pieceBox, pieceFrames, type PieceName } from './pictures';

interface SpriteProps {
  name: PieceName;
  /** Where the piece's foot stands; left out, the piece stays where it was drawn. */
  at?: { x: number; y: number };
  size?: number;
  /** What a living piece does. */
  act?: Act;
  /** Leaves a plain block when the picture fails to load, for a piece the child has to hit. */
  standIn?: boolean;
  className?: string;
  style?: React.CSSProperties;
}

/** One piece of the lit world, placed in stage units. */
export const Sprite: React.FC<SpriteProps> = ({
  name,
  at,
  size = 1,
  act,
  standIn = false,
  className = '',
  style,
}) => {
  const [failed, setFailed] = useState(false);
  const box = pieceBox(name, at, size);
  const place = { ...box, ...style };
  if (failed) {
    return standIn ? (
      <span
        data-stand-in
        className="pointer-events-none absolute rounded-lg bg-muted"
        style={place}
      />
    ) : null;
  }
  const foot = (at ?? MARKS.foot).y - box.top;
  return (
    <Drawn
      url={pictureUrl(name)}
      frames={pieceFrames(name)}
      act={act}
      onError={() => setFailed(true)}
      className={className}
      style={{ transformOrigin: `50% ${foot}px`, ...place }}
    />
  );
};
