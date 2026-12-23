/**
 * Pieces drawn by a camera without perspective (`art/ships.py`, `art/run.py`): each is a box round the
 * point it stands on, in the game's units, so it looks right wherever it is put.
 */
import React from 'react';

/** Left, top, width and height from the point the piece stands on. */
export type PieceBox = readonly number[];

const NOWHERE: PieceBox = [0, 0, 0, 0];

export interface FlatPieceProps {
  url: string;
  box?: PieceBox;
  x: number;
  y: number;
  size?: number;
  className?: string;
  style?: React.CSSProperties;
}

export const FlatPiece: React.FC<FlatPieceProps> = ({
  url,
  box = NOWHERE,
  x,
  y,
  size = 1,
  className = '',
  style,
}) => {
  const [left = 0, top = 0, width = 0, height = 0] = box;
  return (
    <img
      src={url}
      alt=""
      draggable={false}
      className={`pointer-events-none absolute max-w-none ${className}`}
      style={{
        left: x + left * size,
        top: y + top * size,
        width: width * size,
        height: height * size,
        transformOrigin: `${-left * size}px ${-top * size}px`,
        ...style,
      }}
    />
  );
};
