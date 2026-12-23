import React from 'react';
import { Animal } from './Animal';

/** The magpie in the air, flapping, about a point. */
export const Magpie: React.FC<{ size: number }> = ({ size }) => (
  <>
    <Animal name="magpie-1" x={0} y={0} size={size} className="wing-up" />
    <Animal name="magpie-2" x={0} y={0} size={size} className="wing-down" />
  </>
);
