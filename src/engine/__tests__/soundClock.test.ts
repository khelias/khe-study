import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

/** A phone's sound: what it was told, and a clock that goes only while the phone really plays. */
class FakePhone {
  static made: FakePhone[] = [];
  state = 'suspended';
  told: string[] = [];
  /** Whether the phone gives its output back, and whether it leaves a `suspend()` hanging. */
  opens = true;
  hangs = false;
  private goes = false;
  private since = 0;
  private clock = 0;
  destination = {};
  constructor() {
    FakePhone.made.push(this);
  }
  get currentTime() {
    return this.clock + (this.goes ? (Date.now() - this.since) / 1000 : 0);
  }
  /** What a lock or an alarm does: the output closes, and the page is told `says`. */
  close = vi.fn(() => Promise.resolve());
  stop(says: string) {
    this.clock = this.currentTime;
    this.goes = false;
    this.state = says;
  }
  suspend = () => {
    this.told.push('suspend');
    if (this.hangs) return new Promise<void>(() => undefined);
    this.stop('suspended');
    return Promise.resolve();
  };
  resume = () => {
    this.told.push('resume');
    // Without a `suspend()` before it the output stays closed.
    const isFresh = this.clock === 0 || this.told[this.told.length - 2] === 'suspend';
    this.state = 'running';
    if (this.opens && isFresh && !this.goes) {
      this.goes = true;
      this.since = Date.now();
    }
    return Promise.resolve();
  };
  played = 0;
  stopped = 0;
  createGain = () => ({ gain: { value: 0 }, connect: vi.fn() });
  createBufferSource = () => ({
    playbackRate: { value: 1 },
    connect: vi.fn(),
    stop: () => void (this.stopped += 1),
    start: () => void (this.played += 1),
  });
}

class FakeOfflineContext {
  decodeAudioData = () =>
    Promise.resolve({ duration: 1, sampleRate: 1, getChannelData: () => new Float32Array([1]) });
}

const phone = () => FakePhone.made[FakePhone.made.length - 1]!;
const touch = async (...kinds: string[]) => {
  for (const kind of kinds) window.dispatchEvent(new Event(kind));
  await vi.advanceTimersByTimeAsync(10);
};
const TAP = ['pointerdown', 'pointerup', 'touchend', 'click'];
const seconds = (n: number) => vi.advanceTimersByTimeAsync(n * 1000);

const listeners: [EventTarget, string, EventListenerOrEventListenerObject][] = [];

/** A page whose sound goes since its first tap. */
async function playing(isOn = () => true) {
  vi.resetModules();
  const audio = await import('../audio');
  audio.wakeOnTouch(isOn);
  await touch(...TAP);
  await seconds(3);
  return audio;
}

describe('a sound that the phone stopped', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    FakePhone.made = [];
    vi.stubGlobal('AudioContext', FakePhone);
    vi.stubGlobal('OfflineAudioContext', FakeOfflineContext);
    vi.stubGlobal('fetch', () =>
      Promise.resolve({ arrayBuffer: () => Promise.resolve(new ArrayBuffer(1)) }),
    );
    // Every test loads the module anew, and none may hear the touches of another.
    for (const where of [window, document]) {
      const add = where.addEventListener.bind(where);
      vi.spyOn(where, 'addEventListener').mockImplementation(
        (kind: string, heard: EventListenerOrEventListenerObject, how?: unknown) => {
          listeners.push([where, kind, heard]);
          add(kind, heard, how as AddEventListenerOptions);
        },
      );
    }
  });
  afterEach(() => {
    for (const [where, kind, heard] of listeners.splice(0)) {
      where.removeEventListener(kind, heard, { capture: true });
      where.removeEventListener(kind, heard);
    }
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
    vi.useRealTimers();
  });

  it('is never touched while it goes', async () => {
    const { isAudioAwake } = await playing();
    phone().told = [];
    for (let i = 0; i < 5; i++) {
      await touch(...TAP);
      await seconds(1.5);
    }
    expect(phone().told).toEqual([]);
    expect(isAudioAwake()).toBe(true);
  });

  it.each(['running', 'suspended'])(
    'comes back with the next touch when the page is told "%s"',
    async (says) => {
      const { isAudioAwake, playCall } = await playing();
      playCall('call.m4a');
      await seconds(0.1);
      phone().stop(says);
      phone().told = [];
      await seconds(3);
      expect(isAudioAwake()).toBe(false);
      // Nothing waits to sound all at once.
      playCall('call.m4a');
      expect(phone().played).toBe(0);

      await touch('pointerdown');
      expect(phone().told).toEqual(['suspend', 'resume']);
      expect(isAudioAwake()).toBe(true);
      playCall('call.m4a');
      expect(phone().played).toBe(1);
      await seconds(3);
      expect(isAudioAwake()).toBe(true);
    },
  );

  it('comes back also when a finger is only lifted, as at the end of a throw', async () => {
    const { isAudioAwake } = await playing();
    phone().stop('running');
    await seconds(3);
    await touch('touchend');
    expect(isAudioAwake()).toBe(true);
  });

  it('is only asked to go on while the phone itself holds it, and keeps what the touch asked for', async () => {
    const { playCall } = await playing();
    playCall('call.m4a');
    await seconds(0.1);
    phone().stop('interrupted');
    phone().told = [];
    phone().resume = () => {
      phone().told.push('resume');
      return new Promise<void>(() => undefined);
    };
    await touch('pointerdown');
    expect(phone().told).toEqual(['resume']);
    playCall('call.m4a');
    expect(phone().played).toBe(1);
  });

  it('is not closed again by the rest of the tap while its output opens', async () => {
    await playing();
    phone().stop('running');
    await seconds(3);
    phone().told = [];
    // The clock still stands when the finger is lifted.
    phone().opens = false;
    for (const kind of TAP) await touch(kind);
    expect(phone().told).toEqual(['suspend', 'resume']);
    expect(FakePhone.made).toHaveLength(1);
  });

  it('is looked at as soon as the page is back in sight, and goes on by itself where it may', async () => {
    const { isAudioAwake } = await playing();
    const hidden = vi.spyOn(document, 'hidden', 'get').mockReturnValue(true);
    phone().stop('running');
    await seconds(5);
    hidden.mockReturnValue(false);
    document.dispatchEvent(new Event('visibilitychange'));
    await seconds(0.3);
    expect(isAudioAwake()).toBe(false);
    await touch('pointerdown');
    expect(isAudioAwake()).toBe(true);

    phone().stop('suspended');
    phone().told = [];
    document.dispatchEvent(new Event('visibilitychange'));
    expect(phone().told).toEqual(['resume']);
  });

  it('does not sing the rest of a cut bar of the choir over the new one', async () => {
    const { playChoir } = await playing();
    playChoir([{ url: 'wolf.m4a', at: 0, pan: 0 }], 3);
    await seconds(1);
    expect([phone().played, phone().stopped]).toEqual([1, 0]);
    phone().stop('running');
    await seconds(8);
    const cut = phone().played;
    expect(phone().stopped).toBe(cut);
    await touch(...TAP);
    await seconds(1);
    expect([phone().played, phone().stopped]).toEqual([cut + 1, cut]);
  });

  it('can be tried again when the phone never answers', async () => {
    const { isAudioAwake } = await playing();
    phone().stop('running');
    await seconds(3);
    phone().hangs = true;
    await touch(...TAP);
    await seconds(3);
    expect(isAudioAwake()).toBe(false);
    phone().hangs = false;
    await touch(...TAP);
    expect(isAudioAwake()).toBe(true);
  });

  it('gets a new context when the old one cannot be brought back, and his call is heard in it', async () => {
    const { isAudioAwake, playCall } = await playing();
    playCall('call.m4a');
    await seconds(0.1);
    const old = phone();
    playCall('call.m4a');
    old.stop('running');
    old.opens = false;
    for (let i = 0; i < 5; i++) {
      await seconds(3);
      await touch(...TAP);
    }
    expect(FakePhone.made).toHaveLength(2);
    expect(old.close).toHaveBeenCalledOnce();
    expect(isAudioAwake()).toBe(true);
    playCall('call.m4a');
    expect(phone().played).toBe(1);
  });

  it('is left alone while the sound is turned off', async () => {
    await playing(() => false);
    expect(FakePhone.made).toEqual([]);
  });
});
