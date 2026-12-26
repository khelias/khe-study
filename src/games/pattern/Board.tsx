/**
 * "Tee oma laul!" from grade 2 on: eight places by five heights over the blurred clearing, and the six
 * singers. A tap on a singer picks it, a tap on the board puts it there, and one on a filled place
 * takes it away.
 */
import React from 'react';
import { Animal } from '../../components/animals/Animal';
import { Hop } from '../../components/animals/Hop';
import { HEIGHTS, type MySong } from '../../engine/song';
import { CARS, SINGERS, type Singer } from '../../engine/songTrain';
import { useTranslation } from '../../i18n/useTranslation';
import { useProfileText } from '../../hooks/useProfileText';
import { fill } from '../../utils/fill';
import { cellAt, type BoardLayout } from './layout';

/** The highest note's row is the first. */
const ROWS = Array.from({ length: HEIGHTS }, (_, i) => HEIGHTS - 1 - i);
const PLACES = Array.from({ length: CARS }, (_, i) => i);

export const Board: React.FC<{
  layout: BoardLayout;
  notes: MySong;
  picked: Singer;
  /** The place that sounds now, an empty one too. */
  lit: number | null;
  /** The place whose singer has its mouth open. */
  sings: number | null;
  nameOf: (who: Singer) => string;
  onPick: (who: Singer) => void;
  onPlace: (place: number, height: number) => void;
}> = ({ layout, notes, picked, lit, sings, nameOf, onPick, onPlace }) => {
  const { board, column, row, singers, pad } = layout;
  const t = useTranslation();
  const { formatText } = useProfileText();
  const text = t.games.pattern;
  const size = Math.min((row - 6) / 92, (column - 2) / 82);
  return (
    <div className="song-veil absolute inset-0 z-[1500]">
      {/* A place is narrower than a finger on a phone, so the board takes the tap and finds the nearest. */}
      <div
        role="group"
        aria-label={formatText(text.board)}
        data-testid="song-board"
        className="ui-card absolute touch-manipulation"
        style={{ left: board.x, top: board.y, width: board.width, height: board.height }}
        onClick={(event) => {
          const { left, top } = event.currentTarget.getBoundingClientRect();
          const { place, height } = cellAt(layout, event.clientX - left, event.clientY - top);
          onPlace(place, height);
        }}
      >
        {ROWS.map((height, r) =>
          PLACES.map((place) => {
            const note = notes[place];
            const here = note?.height === height ? note.who : null;
            const now = here !== null && sings === place;
            const label = fill(text.place, { n: place + 1, height: height + 1 });
            return (
              <button
                key={`${place} ${height}`}
                type="button"
                data-song-place={`${place} ${height}`}
                aria-label={formatText(here ? `${label}: ${nameOf(here)}` : label)}
                aria-pressed={here !== null}
                // By the keyboard or a screen reader; a finger's tap is the board's.
                onClick={(event) => {
                  event.stopPropagation();
                  onPlace(place, height);
                }}
                className={`pointer-events-none absolute rounded-lg ${lit === place ? 'song-lit' : 'bg-sunken'}`}
                style={{
                  left: pad + place * column + 1.5,
                  top: pad + r * row + 1.5,
                  width: column - 3,
                  height: row - 3,
                }}
              >
                {here && (
                  <span
                    className="hide-pops absolute"
                    style={{ left: column / 2 - 1.5, top: row * 0.9 }}
                  >
                    <Hop on={now} up={row * 0.18}>
                      <Animal name={here} x={0} y={0} size={size} act={now ? 'sing' : 'stand'} />
                    </Hop>
                  </span>
                )}
              </button>
            );
          }),
        )}
      </div>
      {SINGERS.map((who, i) => {
        const { x, y, d } = singers[i]!;
        return (
          <button
            key={who}
            type="button"
            data-testid="song-singer"
            data-qa-who={import.meta.env.DEV ? who : undefined}
            aria-label={nameOf(who)}
            aria-pressed={who === picked}
            onClick={() => onPick(who)}
            className={`song-singer absolute overflow-clip ${who === picked ? 'song-singer-picked' : ''}`}
            style={{ left: x - d / 2, top: y - d / 2, width: d, height: d }}
          >
            <Animal name={who} x={d * 0.47} y={d * 0.9} size={d / 104} />
          </button>
        );
      })}
    </div>
  );
};
