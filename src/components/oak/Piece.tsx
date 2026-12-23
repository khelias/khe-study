import React from 'react';
import { FlatPiece, type FlatPieceProps } from '../world/FlatPiece';
import { pieceBox, pieceUrl, type PieceName } from './pictures';

/** One of the oak's pictures, standing at a point. */
export const Piece: React.FC<Omit<FlatPieceProps, 'url' | 'box'> & { name: PieceName }> = ({
  name,
  ...at
}) => <FlatPiece url={pieceUrl(name)} box={pieceBox(name)} {...at} />;
