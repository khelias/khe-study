/**
 * Pieces drawn by a camera without perspective (`art/ships.py`, `art/run.py`): each is a box round the
 * point it stands on, in the game's units, so it looks right wherever it is put.
 */
import React from 'react';
import type { Act } from '../../engine/alive';
import { Drawn } from './Drawn';

/** Left, top, width and height from the point the piece stands on, and the frames of a living one. */
export type PieceBox = readonly number[];

const NOWHERE: PieceBox = [0, 0, 0, 0];

export interface FlatPieceProps {
  url: string;
  box?: PieceBox;
  x: number;
  y: number;
  size?: number;
  /** What a living piece does. */
  act?: Act;
  className?: string;
  style?: React.CSSProperties;
  onAnimationEnd?: () => void;
}

export const FlatPiece: React.FC<FlatPieceProps> = ({
  url,
  box = NOWHERE,
  x,
  y,
  size = 1,
  act,
  className,
  style,
  onAnimationEnd,
}) => {
  const [left = 0, top = 0, width = 0, height = 0, frames] = box;
  return (
    <Drawn
      url={url}
      frames={frames}
      act={act}
      className={className}
      style={{
        left: x + left * size,
        top: y + top * size,
        width: width * size,
        height: height * size,
        transformOrigin: `${-left * size}px ${-top * size}px`,
        ...style,
      }}
      onAnimationEnd={onAnimationEnd}
    />
  );
};
