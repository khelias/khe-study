/** The animals' real voices, cut from free recordings by `art/voices.py`. Who has none, says nothing. */
import { useEffect } from 'react';
import { fetchRecording, playRecording } from '../../engine/audio';
import { byName } from '../world/pictureSet';
import lengths from './voices/voices.json';

const URLS = byName(
  import.meta.glob<string>('./voices/*.m4a', {
    eager: true,
    query: '?url&no-inline',
    import: 'default',
  }),
);

export const VOICED = Object.keys(lengths);
export const voiceUrl = (who: string): string => URLS[who] ?? '';
/** How long it calls, in milliseconds. */
export const voiceMs = (who: string): number => (lengths as Record<string, number>)[who]! * 1000;

let hush: (() => void) | undefined;
/** Whoever calls falls silent. */
export const hushCall = (): void => hush?.();

/** It calls, and whoever called before falls silent; false for one without a voice. */
export function callOut(who: string, on: boolean): boolean {
  const url = voiceUrl(who);
  if (url) hush = playRecording(url, on);
  return url !== '';
}

/** Fetches the voices of those a game may let call, so that the first call is not late. */
export function useVoices(who: readonly string[]): void {
  const all = who.join(' ');
  useEffect(() => {
    for (const one of all.split(' ')) if (voiceUrl(one)) void fetchRecording(voiceUrl(one));
  }, [all]);
}

/** On a screen where animals call: a call ends when the child leaves, puts the page away or turns the sound off. */
export function useHush(soundEnabled: boolean): void {
  useEffect(() => {
    if (!soundEnabled) hushCall();
  }, [soundEnabled]);
  useEffect(() => {
    const hide = () => document.hidden && hushCall();
    document.addEventListener('visibilitychange', hide);
    return () => {
      document.removeEventListener('visibilitychange', hide);
      hushCall();
    };
  }, []);
}
