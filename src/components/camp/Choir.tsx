/** The singers of the child's newest song: they come before the camp, and each hops on its note. */
import React from 'react';
import { heardOf, singersOf, type MySong } from '../../engine/song';
import { Animal } from '../animals/Animal';
import { Hop } from '../animals/Hop';

/** Where they stand, on both sides of Lallipall: the first ones for a small choir. In the scene's units. */
const STANDS = [184, 322, 132, 370, 80, 30];
export const CHOIR_FOOT = 632;
const SIZE = 0.6;
/** How high a hop is, and how much higher for each height of a note. */
const HOP = { least: 10, more: 9 };

export const Choir: React.FC<{ song: MySong; at: number }> = ({ song, at }) => {
  const singers = singersOf(song);
  const stands = STANDS.slice(0, singers.length).sort((a, b) => a - b);
  const note = heardOf(song)[at];
  return singers.map((who, i) => {
    const sings = note?.who === who;
    return (
      <span
        key={who}
        data-testid="choir-singer"
        data-sings={sings}
        className="hide-pops absolute"
        style={{ left: stands[i], top: CHOIR_FOOT }}
      >
        <Hop on={sings} up={HOP.least + HOP.more * (note?.height ?? 0)} note={at}>
          <Animal name={who} x={0} y={0} size={SIZE} act={sings ? 'sing' : 'idle'} />
        </Hop>
      </span>
    );
  });
};
