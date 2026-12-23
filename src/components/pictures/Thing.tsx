import React from 'react';
import { THINGS } from './things';

interface ThingProps {
  name: string;
  size: number;
  className?: string;
  style?: React.CSSProperties;
}

export const Thing: React.FC<ThingProps> = ({ name, size, className = '', style }) => (
  <img
    src={THINGS[name]}
    alt=""
    width={size}
    height={size}
    draggable={false}
    data-thing={name}
    className={`pointer-events-none max-w-none shrink-0 select-none ${className}`}
    style={style}
  />
);
