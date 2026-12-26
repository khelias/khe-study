import { useCallback, useEffect, useRef, useState } from 'react';
import { playNote, wakeAudio } from '../engine/audio';
import { BEAT, heardOf, type MySong } from '../engine/song';

/** The last note rings out before whoever sang goes. */
const AFTER_MS = 700;

interface Playing {
  song: MySong;
  /** The place that sounds now; before the first one while the singers come. */
  at: number;
}

/** Sings one kept song at a time, from its first note to its last; `playing` says where it is. */
export function useSongPlayer(soundEnabled: boolean) {
  const [playing, setPlaying] = useState<Playing | null>(null);
  /** When the first note sounds: the others are counted from it, so the beat holds. */
  const startRef = useRef(0);
  const soundRef = useRef(soundEnabled);
  useEffect(() => {
    soundRef.current = soundEnabled;
  }, [soundEnabled]);

  /** After `lead` milliseconds, for the singers to come. */
  const play = useCallback((song: MySong, lead = 0) => {
    if (soundRef.current) wakeAudio();
    startRef.current = performance.now() + lead;
    setPlaying({ song, at: -1 });
  }, []);
  const stop = useCallback(() => setPlaying(null), []);

  useEffect(() => {
    if (!playing) return;
    const heard = heardOf(playing.song);
    const next = playing.at + 1;
    const ends = next >= heard.length;
    const due = startRef.current + next * BEAT * 1000 + (ends ? AFTER_MS : 0);
    const timer = setTimeout(
      () => {
        if (ends) return setPlaying(null);
        const note = heard[next];
        if (note) playNote(note, soundRef.current);
        setPlaying({ song: playing.song, at: next });
      },
      Math.max(0, due - performance.now()),
    );
    return () => clearTimeout(timer);
  }, [playing]);

  useEffect(() => {
    const hidden = () => document.hidden && stop();
    document.addEventListener('visibilitychange', hidden);
    return () => document.removeEventListener('visibilitychange', hidden);
  }, [stop]);

  return { playing, play, stop };
}
