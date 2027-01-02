import { beforeEach, describe, expect, it, vi } from 'vitest';
import { SINGERS } from '../songTrain';

interface Started {
  url: string;
  at: number;
  rate: number;
  from: number;
}

const started: Started[] = [];
const stopped: string[] = [];
let now = 0;
/** What every sound holds, a hundred a second. */
let samples = new Float32Array([1]);

/** The last context made, whose clock a test lets go. */
let context: FakeAudioContext;

class FakeAudioContext {
  state = 'suspended';
  constructor() {
    // eslint-disable-next-line @typescript-eslint/no-this-alias
    context = this;
  }
  destination = {};
  resume = vi.fn(() => Promise.resolve());
  get currentTime() {
    return now;
  }
  createGain = () => ({ gain: { value: 0 }, connect: vi.fn() });
  createBufferSource = () => {
    const source = {
      buffer: null as { url: string } | null,
      playbackRate: { value: 1 },
      connect: vi.fn(),
      stop: () => stopped.push(source.buffer?.url ?? ''),
      start: (at: number, from = 0) => {
        started.push({
          url: source.buffer?.url ?? '',
          at,
          rate: source.playbackRate.value,
          from,
        });
      },
    };
    return source;
  };
}

/** Its fake response carries its url as its bytes, so a test sees which sound it was. */
class FakeOfflineContext {
  decodeAudioData = (bytes: ArrayBuffer) =>
    Promise.resolve({
      url: new TextDecoder().decode(bytes),
      duration: 1,
      sampleRate: 100,
      getChannelData: () => samples,
    });
}

const settle = () => new Promise((resolve) => setTimeout(resolve, 0));

/** A fresh module, with every sound fetched and decoded. */
async function loaded() {
  vi.resetModules();
  const audio = await import('../audio');
  audio.fetchSounds();
  await settle();
  await settle();
  return audio;
}

const names = () => started.map(({ url }) => /(\w+)\.m4a/.exec(url)?.[1]);

const arriving = (url: string) =>
  Promise.resolve({ arrayBuffer: () => Promise.resolve(new TextEncoder().encode(url).buffer) });

describe('the sounds', () => {
  it('play with an iPhone on silent, from the first one on', async () => {
    const session = { type: 'auto' };
    vi.stubGlobal('navigator', { audioSession: session });
    const { playSound } = await loaded();
    expect(session.type).toBe('auto');
    playSound('tap');
    expect(session.type).toBe('playback');
    vi.unstubAllGlobals();
  });

  beforeEach(() => {
    started.length = 0;
    stopped.length = 0;
    now = 1;
    vi.stubGlobal('AudioContext', FakeAudioContext);
    vi.stubGlobal('OfflineAudioContext', FakeOfflineContext);
    vi.stubGlobal('fetch', arriving);
    return () => vi.unstubAllGlobals();
  });

  it('says whose voice can be heard: none before it came, and none where the browser has no sound', async () => {
    const audio = await loaded();
    expect(audio.canSing('duck')).toBe(true);
    vi.resetModules();
    const early = await import('../audio');
    expect(early.canSing('duck')).toBe(false);
    vi.stubGlobal(
      'AudioContext',
      class {
        constructor() {
          throw new Error('no sound');
        }
      },
    );
    expect((await loaded()).canSing('duck')).toBe(false);
  });

  it('has a file for every name', async () => {
    const audio = await loaded();
    const sounds = ['correct', 'wrong', 'click', 'win', 'connect', 'lay', 'take', 'tilt'] as const;
    const moments = ['munch', 'lifeLost', 'streak', 'star', 'levelUp', 'raft'] as const;
    for (const sound of sounds) {
      now += 1;
      audio.playSound(sound);
    }
    for (const moment of moments) {
      now += 1;
      audio.playMoment(moment);
    }
    expect(names()).toEqual(
      'right wrong tap streak take lay take tilt munch lifeLost streak star levelUp raft'.split(
        ' ',
      ),
    );
  });

  it('stays silent when sound is off', async () => {
    const audio = await loaded();
    audio.playSound('correct', false);
    audio.playMoment('right', false);
    audio.playChord(false);
    expect(started).toEqual([]);
  });

  it('has a voice for every singer, and sings flat when it is wrong', async () => {
    const audio = await loaded();
    for (const who of SINGERS) audio.playSinger(who);
    audio.playSinger('bear', true, true);
    expect(names()).toEqual([...SINGERS, 'bear']);
    expect(started.map(({ rate }) => rate)).toEqual([1, 1, 1, 1, 1, 1, 0.9]);
  });

  it('leaves out the silence a sound begins with, or it comes late', async () => {
    samples = new Float32Array([0, 0.001, 0, 0, 0, 0, 0, 0, 0, 0, 0.2, 1]);
    const audio = await loaded();
    samples = new Float32Array([1]);
    audio.playSound('tap');
    expect(started[0]?.from).toBeCloseTo(0.095);
  });

  it('starts a delayed moment later on the audio clock', async () => {
    const audio = await loaded();
    audio.playMoment('lifeLost', true, 0.3);
    expect(started[0]?.at).toBeCloseTo(1.3);
  });

  it('raises the scale note by note and rolls the chord', async () => {
    const audio = await loaded();
    for (let step = 0; step < 12; step++) audio.playScaleNote(step);
    const rates = started.map(({ rate }) => rate);
    expect(rates.slice(0, 10)).toEqual([...rates.slice(0, 10)].sort((a, b) => a - b));
    expect(rates[0]).toBe(1);
    started.length = 0;
    audio.playChord();
    expect(names()).toEqual(['string', 'string', 'string', 'string']);
  });

  it('plays a recording once it is here, and stops it before and after it has begun', async () => {
    const audio = await loaded();
    const early = audio.playRecording('wolf.m4a');
    early();
    await settle();
    expect(started).toEqual([]);

    const stop = audio.playRecording('wolf.m4a');
    await settle();
    expect(names()).toEqual(['wolf']);
    stop();
    stop();
    expect(stopped).toEqual(['wolf.m4a']);

    audio.playRecording('owl.m4a');
    await settle();
    audio.playRecording('raven.m4a');
    await settle();
    expect(names()).toEqual(['wolf', 'owl', 'raven']);
    expect(stopped).toEqual(['wolf.m4a', 'owl.m4a']);

    audio.playRecording('fox.m4a', false)();
    await settle();
    expect(names()).toEqual(['wolf', 'owl', 'raven']);
  });

  it('calls to the end: no call begins while one sounds', async () => {
    const audio = await loaded();
    audio.playCall('call.m4a');
    await settle();
    expect(started).toEqual([]);
    audio.playCall('call.m4a');
    audio.playCall('call.m4a');
    expect(names()).toEqual(['call']);
    now += 1.1;
    audio.playCall('call.m4a', false);
    expect(names()).toEqual(['call']);
    audio.playCall('call.m4a');
    expect(names()).toEqual(['call', 'call']);
    expect(stopped).toEqual([]);
  });

  it('calls with several voices, and no other call begins until the last of them ends', async () => {
    const audio = await loaded();
    const both = ['a.m4a', 'b.m4a'];
    audio.playCalls(both);
    await settle();
    audio.playCalls(both);
    expect(names()).toEqual(['a', 'b']);
    now += 1.2;
    audio.playCall('a.m4a');
    expect(names()).toEqual(['a', 'b']);
    now += 0.3;
    audio.playCall('a.m4a');
    expect(names()).toEqual(['a', 'b', 'a']);
  });

  it('asks for a recording again that did not come', async () => {
    const audio = await loaded();
    vi.stubGlobal(
      'fetch',
      vi.fn(() => Promise.reject(new Error('offline'))),
    );
    audio.playRecording('owl.m4a');
    await settle();
    expect(started).toEqual([]);
    vi.stubGlobal('fetch', arriving);
    audio.playRecording('owl.m4a');
    await settle();
    expect(names()).toEqual(['owl']);
  });

  it('stays silent while the sounds cannot be fetched, and asks again', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(() => Promise.reject(new Error('offline'))),
    );
    const audio = await loaded();
    expect(() => audio.playMoment('right')).not.toThrow();
    expect(started).toEqual([]);
    await settle();

    vi.stubGlobal('fetch', arriving);
    audio.playMoment('right');
    await settle();
    await settle();
    audio.playMoment('right');
    expect(names()).toEqual(['right']);
  });

  it('sing as a choir only once the clock goes, and stop when told', async () => {
    const { playChoir } = await loaded();
    vi.useFakeTimers();
    try {
      const parts = ['wolf', 'owl'].map((who, i) => ({ url: `${who}.m4a`, at: i, pan: 0 }));
      const stop = playChoir(parts, 3);
      // Nobody has touched the page yet, and nothing waits to sound all at once.
      await vi.advanceTimersByTimeAsync(30_000);
      expect(started).toEqual([]);
      context.state = 'running';
      vi.spyOn(context, 'currentTime', 'get').mockImplementation(() => Date.now() / 1000);
      await vi.advanceTimersByTimeAsync(400);
      expect(names()).toEqual(['wolf', 'owl']);
      expect(started[1]!.at - started[0]!.at).toBeCloseTo(1);
      await vi.advanceTimersByTimeAsync(3000);
      expect(names()).toEqual(['wolf', 'owl', 'wolf', 'owl']);
      stop();
      await vi.advanceTimersByTimeAsync(10_000);
      expect(started).toHaveLength(4);
      expect(stopped).toHaveLength(4);
      expect(playChoir(parts, 3, false)()).toBeUndefined();
    } finally {
      vi.useRealTimers();
    }
  });
});
