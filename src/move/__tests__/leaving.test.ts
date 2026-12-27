import { afterEach, describe, expect, it, vi } from 'vitest';
import { ARRIVAL, ASKED_KEY, takeArrival, TAKEN_KEY } from '../arrival';
import { leaveForOldProgress } from '../detour';
import { readSave } from '../readSave';

vi.mock('../../site', () => ({
  HANDOVER_LIVE: true,
  MOVED: true,
  OLD_ORIGIN: 'https://old.example',
  SITE_ORIGIN: 'https://new.example',
}));

afterEach(() => {
  vi.unstubAllGlobals();
  localStorage.clear();
  sessionStorage.clear();
});

describe('a save sent by another site', () => {
  it('is not taken', () => {
    const save = encodeURIComponent(JSON.stringify({ s: null, l: 'en' }));
    vi.stubGlobal('location', {
      hash: `#seis=${save}`,
      pathname: '/',
      search: '',
      reload: vi.fn(),
    });
    vi.stubGlobal('document', { referrer: 'https://old.example.evil.test/' });
    vi.stubGlobal('window', { stop: vi.fn() });
    takeArrival(readSave, 'https://old.example', 'store', ASKED_KEY, ARRIVAL, 'locale', TAKEN_KEY);
    expect(localStorage.getItem('locale')).toBeNull();
    expect(localStorage.getItem(ASKED_KEY)).not.toBe('asked');
  });
});

describe('the detour', () => {
  const at = () => {
    const replace = vi.fn();
    vi.stubGlobal('location', {
      origin: 'https://new.example',
      pathname: '/games/x',
      search: '',
      replace,
    });
    localStorage.setItem(ASKED_KEY, 'ask');
    return replace;
  };

  it('goes through the old address when online', () => {
    const replace = at();
    expect(leaveForOldProgress()).toBe(true);
    expect(replace).toHaveBeenCalledWith('https://old.example/study/games/x');
  });

  it('stays when offline', () => {
    const replace = at();
    vi.spyOn(navigator, 'onLine', 'get').mockReturnValue(false);
    expect(leaveForOldProgress()).toBe(false);
    expect(replace).not.toHaveBeenCalled();
  });
});
