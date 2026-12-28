/** A night as it is played: its sounds, its clock and what the round is told; the rules are the engine's. */
import { useCallback, useEffect, useRef, useState } from 'react';
import { callOut, hushCall, voiceMs, voiceUrl } from '../../components/animals/voices';
import { fetchRecording, playChoir, playMoment, playSound } from '../../engine/audio';
import {
  comeBack,
  nextTurn,
  nightfall,
  soundsIn,
  targetOf,
  touched,
  type Night,
} from '../../engine/choirNight';
import type { ChoirTask } from '../../engine/forestChoir';
import type { ForestAnimal } from '../../engine/ownForest';
import { keptOf, usePlaySessionStore } from '../../stores/playSessionStore';
import { useHidden, useLater } from '../ownForest/go';
import type { GameViewProps } from '../registry';

/** How far to a side each of the places is heard, -1 to 1 (`SPOTS`). */
const PAN: readonly number[] = [-0.4, 0.4, 0.7, -0.7, -0.3, 0.3, -0.6, 0.6, -0.5, 0, 0.5];

const BARS_BEFORE = 2;
const CLOUD_MS = 2400;
/** Between a voice heard alone and the others beginning again. */
const AFTER_MS = 700;

/** The night as the child finds it: a new one, or the one it left. */
export function nightOf(uid: string, tasks: readonly ChoirTask[]): Night {
  const kept = keptOf<Night>('round', uid);
  return kept ? comeBack(kept, tasks) : nightfall(tasks);
}

export function useChoir({
  uid,
  tasks,
  begun,
  everyone,
  ready,
  paused,
  soundEnabled,
  onAnswer,
}: {
  uid: string;
  tasks: readonly ChoirTask[];
  begun: Night;
  /** Whom the night brings, found or not. */
  everyone: readonly ForestAnimal[];
  ready: boolean;
  paused: boolean;
  soundEnabled: boolean;
  onAnswer: GameViewProps['onAnswer'];
}) {
  const [night, setNight] = useState(begun);
  const nightRef = useRef(night);
  const change = useCallback(
    (to: Partial<Night>) => {
      nightRef.current = { ...nightRef.current, ...to };
      setNight(nightRef.current);
      usePlaySessionStore.getState().keep('round', uid, nightRef.current);
    },
    [uid],
  );
  /** Someone calls alone, and the choir waits; `seen` when it is one the child touched, for the ear tells nothing. */
  const [alone, setAlone] = useState<{ who: ForestAnimal; seen: boolean } | null>(null);
  /** Begins the choir anew. */
  const [go, setGo] = useState(0);
  const [lost, setLost] = useState(false);
  const later = useLater();
  const hidden = useHidden();
  const { phase, turn } = night;
  const task = tasks[turn]!;

  const voices = everyone.join(' ');
  useEffect(() => {
    for (const id of voices.split(' '))
      void fetchRecording(voiceUrl(id)).then((here) => {
        if (!here) setLost(true);
      });
  }, [voices]);

  const bar = soundsIn(night, task);
  const sounding = bar?.calls.map(({ id }) => id) ?? [];
  const heard = sounding.join(' ');
  const plays = ready && !paused && !hidden && !alone && bar !== null;
  useEffect(() => {
    if (!plays) return;
    const stop = playChoir(
      bar.calls.map(({ id, at }) => {
        const spot = task.shapes.find((one) => one.id === id)?.spot;
        return { url: voiceUrl(id), at, pan: spot === undefined ? 0 : PAN[spot]! };
      }),
      bar.long,
      soundEnabled,
    );
    if (phase !== 'sings') return stop;
    const timer = setTimeout(() => change({ phase: 'cloud' }), BARS_BEFORE * bar.long * 1000);
    return () => {
      stop();
      clearTimeout(timer);
    };
    // `heard`, the turn and the phase say all there is of what sounds.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [plays, heard, phase, turn, go, soundEnabled]);

  useEffect(() => {
    if (phase !== 'cloud' || paused) return;
    playSound('leaves', soundEnabled);
    const timer = setTimeout(() => change({ phase: 'less' }), CLOUD_MS);
    return () => clearTimeout(timer);
  }, [phase, paused, soundEnabled, change]);

  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);
  /** One after another, each heard alone; then the choir goes on. */
  const callAlone = (ids: readonly ForestAnimal[], { after = 0, seen = true } = {}) => {
    clearTimeout(timer.current);
    hushCall();
    const [id, ...rest] = ids;
    setAlone(id ? { who: id, seen } : null);
    if (!id) return;
    const call = () => {
      callOut(id, soundEnabled);
      timer.current = setTimeout(
        () => callAlone(rest, { seen }),
        voiceMs(id) + (rest.length ? 350 : AFTER_MS),
      );
    };
    if (after) timer.current = setTimeout(call, after);
    else call();
  };

  const quiet = paused || hidden || !soundEnabled;
  const [wasQuiet, setWasQuiet] = useState(quiet);
  if (quiet !== wasQuiet) {
    setWasQuiet(quiet);
    // Whoever was still to call alone does not, and the choir goes on once the child is back.
    if (quiet) setAlone(null);
  }
  useEffect(() => {
    if (!quiet) return;
    clearTimeout(timer.current);
    hushCall();
  }, [quiet]);

  const tell = () => {
    const { missed, shown } = nightRef.current;
    onAnswer(true, {
      met: task.bar.calls.map(({ id }) => id),
      ...((missed || shown) && { revealed: true }),
    });
  };
  const following = () => {
    change(nextTurn(nightRef.current, tasks));
    if (nightRef.current.phase !== 'end') usePlaySessionStore.getState().startTask();
  };
  const touch = (who: ForestAnimal) => {
    const now = touched(nightRef.current, task, who);
    if (!now) return;
    change(now.night);
    if (now.what === 'on') callOut(who, soundEnabled);
    if (now.what === 'wrong') {
      playMoment('wrong', soundEnabled);
      callAlone([who], { after: 450 });
      if (now.costs) onAnswer(false);
    }
    if (now.what !== 'found' && now.what !== 'done') return;
    // It calls at once, and the chime comes when it has called.
    callAlone([who]);
    playMoment('right', soundEnabled, voiceMs(who) / 1000);
    if (now.what === 'found') return;
    // The last one is told of when the child leaves its own choir, for the round ends with it.
    if (turn < tasks.length - 1) tell();
    later(following, voiceMs(who) + 1900);
  };
  /** The ear: who calls is heard one by one, or the song by the fire once more from its beginning. */
  const hear = () => {
    if (alone || phase === 'done' || phase === 'cloud') return;
    if (task.sort === 'silent') {
      change({ phase: 'sings', said: null });
      setGo((now) => now + 1);
    } else callAlone(sounding, { seen: false });
  };

  const target = targetOf(night, task);
  return {
    night,
    task,
    /** Who calls alone after a touch. */
    answers: alone?.seen ? alone.who : null,
    /** Without sound, or a voice that does not come, words say what is heard. */
    silent: lost || !soundEnabled,
    sounding,
    target,
    /** The lamp: shows whom to touch, once it is paid for. */
    help: (pay: () => boolean) => {
      if (target && night.shown !== target && pay()) change({ shown: target });
    },
    touch,
    hear,
    finish: tell,
  };
}
