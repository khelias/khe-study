import React from 'react';
import { FlatPiece, type FlatPieceProps } from '../../components/world/FlatPiece';
import { pieceBox, pieceUrl, type PieceName } from './pictures';

/** One of the lake's pictures, standing at a point of the board or the pier. */
export const Piece: React.FC<Omit<FlatPieceProps, 'url' | 'box'> & { name: PieceName }> = ({
  name,
  ...at
}) => <FlatPiece url={pieceUrl(name)} box={pieceBox(name)} {...at} />;
