import React from 'react';
import type { Act } from '../../engine/alive';
import type { Hat } from '../../engine/lallipall';
import { FlatPiece } from '../world/FlatPiece';
import { himBox, himUrl } from './pictures';

/** Lallipall alone, standing on the point he is put at. */
export const Figure: React.FC<{ hat?: Hat; act?: Act }> = ({ hat = 'none', act = 'idle' }) => (
  <FlatPiece url={himUrl(hat)} box={himBox(hat)} x={0} y={0} act={act} />
);
