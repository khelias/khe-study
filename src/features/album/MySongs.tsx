/** The songs the child kept, the newest first: each a row of its animals, to be heard or thrown away. */
import React, { useState } from 'react';
import { Play, Square, Trash2 } from 'lucide-react';
import { Animal } from '../../components/animals/Animal';
import { Hop } from '../../components/animals/Hop';
import { InlinePrompt } from '../../components/shared';
import { animalName } from '../../curriculum/packs/language/spatialSentences';
import { HEIGHTS, withoutSong, type MySong } from '../../engine/song';
import { useProfileText } from '../../hooks/useProfileText';
import { useSongPlayer } from '../../hooks/useSongPlayer';
import { getLocale } from '../../i18n';
import { useTranslation } from '../../i18n/useTranslation';
import { fill } from '../../utils/fill';
import { useGameStore } from '../../stores/gameStore';

/** An animal in its place, and the row it stands in, in pixels. */
const SIZE = 0.34;
const STEP = 5;
const TALL = 38 + STEP * (HEIGHTS - 1);

/** Drawn again only when its own song goes on. */
const Notes = React.memo<{ song: MySong; at: number | null }>(({ song, at }) => (
  <span aria-hidden className="flex min-w-0 flex-1" style={{ height: TALL }}>
    {song.map((note, place) => (
      <span key={place} className="relative min-w-0 flex-1">
        {note && (
          <span
            className="hide-pops absolute left-1/2"
            style={{ top: TALL - 2 - note.height * STEP }}
          >
            <Hop on={at === place} up={8}>
              <Animal
                name={note.who}
                x={0}
                y={0}
                size={SIZE}
                act={at === place ? 'sing' : 'stand'}
              />
            </Hop>
          </span>
        )}
      </span>
    ))}
  </span>
));
Notes.displayName = 'Notes';

export const MySongs: React.FC = () => {
  const t = useTranslation();
  const { formatText } = useProfileText();
  const songs = useGameStore((state) => state.activeLearnerProfile.songs);
  const changeSongs = useGameStore((state) => state.changeSongs);
  const soundEnabled = useGameStore((state) => state.soundEnabled);
  const { playing, play, stop } = useSongPlayer(soundEnabled);
  const [asked, setAsked] = useState<number | null>(null);
  if (songs.length === 0) return null;

  const locale = getLocale();
  const rows = songs.map((song, index) => ({ song, index })).reverse();
  const button = 'ui-icon-btn shrink-0';
  return (
    <section aria-labelledby="album-songs" className="mb-9">
      <h2 id="album-songs" className="ui-heading mb-3">
        {formatText(t.songs.all)}
      </h2>
      <ul className="grid gap-2.5 sm:grid-cols-2">
        {rows.map(({ song, index }) => {
          const sings = playing?.song === song;
          const name = fill(t.songs.song, {
            n: index + 1,
            singers: song
              .flatMap((note) => (note ? [animalName(note.who, locale)] : []))
              .join(', '),
          });
          return (
            <li
              key={JSON.stringify(song)}
              data-testid="my-song-row"
              aria-label={formatText(name)}
              className="ui-card flex items-center gap-1.5 p-2"
            >
              <button
                type="button"
                aria-label={formatText(sings ? t.songs.stop : t.songs.play)}
                onClick={() => (sings ? stop() : play(song))}
                className={button}
              >
                {sings ? (
                  <Square size={20} fill="currentColor" aria-hidden />
                ) : (
                  <Play size={22} fill="currentColor" aria-hidden />
                )}
              </button>
              <Notes
                song={song}
                // The player begins at the first note, and the row shows the rests before it too.
                at={sings && playing.at >= 0 ? song.findIndex(Boolean) + playing.at : null}
              />
              <button
                type="button"
                aria-label={formatText(t.songs.remove)}
                onClick={() => {
                  stop();
                  setAsked(index);
                }}
                className={button}
              >
                <Trash2 size={20} aria-hidden />
              </button>
            </li>
          );
        })}
      </ul>
      {asked !== null && (
        <InlinePrompt
          variant="confirm"
          destructive
          title={formatText(t.songs.removeAsk)}
          confirmLabel={formatText(t.songs.removeYes)}
          cancelLabel={formatText(t.common.cancel)}
          onConfirm={() => {
            changeSongs((now) => withoutSong(now, asked));
            setAsked(null);
          }}
          onCancel={() => setAsked(null)}
        />
      )}
    </section>
  );
};
