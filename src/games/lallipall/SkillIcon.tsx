/** What a friend can do, after the sign that is over him in the air (`stage/scene/signs.ts`). */
import React from 'react';
import type { Friend } from '../../engine/lallipall';

const CHEVRON = 'M-5 2.5 0-2.5 5 2.5';
const chevron = (x: number, y: number, turn = 0) => (
  <path key={`${x} ${y}`} d={CHEVRON} transform={`translate(${x} ${y}) rotate(${turn})`} />
);
const dot = (x: number, y: number) => (
  <circle key={x} cx={x} cy={y} r={2.6} className="lalli-dot" />
);
const SIGNS: Readonly<Record<Friend, React.ReactNode>> = {
  nunnu: [chevron(12, 7), chevron(12, 12), chevron(12, 17)],
  ossu: [dot(5.5, 14), dot(12, 9.5), dot(18.5, 14)],
  liisu: [chevron(5.5, 12, -90), dot(12, 12), chevron(18.5, 12, 90)],
  krastu: [chevron(5, 13, -75), dot(12, 15), chevron(12, 6), chevron(19, 13, 75)],
  muki: (
    <>
      <circle cx={12} cy={12} r={7.5} />
      <path d="M12 8v4h3.4" />
    </>
  ),
};

export const SkillIcon: React.FC<{ who: Friend }> = ({ who }) => (
  <svg viewBox="0 0 24 24" aria-hidden className="lalli-skill">
    {SIGNS[who]}
  </svg>
);
