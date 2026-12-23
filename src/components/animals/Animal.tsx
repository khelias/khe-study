import React from 'react';
import { FlatPiece, type FlatPieceProps } from '../world/FlatPiece';
import { animalBox, animalUrl, type AnimalName } from './pictures';

/** One of the animals or their things, standing at a point. */
export const Animal: React.FC<Omit<FlatPieceProps, 'url' | 'box'> & { name: AnimalName }> = ({
  name,
  ...at
}) => <FlatPiece url={animalUrl(name)} box={animalBox(name)} {...at} />;
