import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { setLocale } from '../../../i18n';
import { readSave } from '../../../move/readSave';
import { useGameStore } from '../../../stores/gameStore';
import { setLearnerMeta } from '../../../test/utils';

/** A fresh module each time, since an offer or an added app is remembered for the page's life. */
async function show(device: { coarse?: boolean; standalone?: boolean; touch?: number } = {}) {
  vi.resetModules();
  vi.spyOn(window, 'matchMedia').mockImplementation(
    (query) =>
      ({ matches: query === '(pointer: coarse)' && device.coarse === true }) as MediaQueryList,
  );
  if (device.standalone !== undefined) {
    Object.defineProperty(navigator, 'standalone', {
      value: device.standalone,
      configurable: true,
    });
  }
  Object.defineProperty(navigator, 'maxTouchPoints', {
    value: device.touch ?? 0,
    configurable: true,
  });
  const { watchInstallOffer } = await import('../../../offline/install');
  watchInstallOffer();
  const { InstallRow } = await import('../InstallRow');
  render(<InstallRow />);
}

const row = () => screen.queryByRole('button', { name: /^Pane Lallipall avakuvale/ });

describe('InstallRow', () => {
  beforeEach(() => {
    localStorage.clear();
    sessionStorage.clear();
    setLocale('et');
    useGameStore.getState().resetGame();
  });
  afterEach(() => {
    vi.restoreAllMocks();
    Reflect.deleteProperty(navigator, 'standalone');
    Reflect.deleteProperty(navigator, 'maxTouchPoints');
    Reflect.deleteProperty(navigator, 'clipboard');
  });

  it('is not there on a computer or in the installed app', async () => {
    await show();
    expect(row()).toBeNull();
    await show({ standalone: true, touch: 5, coarse: true });
    expect(row()).toBeNull();
  });

  it('shows the menu steps on a phone whose browser makes no offer', async () => {
    await show({ coarse: true });
    fireEvent.click(row()!);
    expect(within(screen.getByRole('dialog')).getAllByRole('listitem')).toHaveLength(2);
  });

  it("opens Chrome's own question, and goes away once the app is there", async () => {
    await show({ coarse: true });
    const prompt = vi.fn(() => Promise.resolve({ outcome: 'accepted' }));
    const offer = Object.assign(new Event('beforeinstallprompt', { cancelable: true }), { prompt });
    act(() => void window.dispatchEvent(offer));
    expect(offer.defaultPrevented).toBe(true);
    await act(() => {
      fireEvent.click(row()!);
      return Promise.resolve();
    });
    expect(prompt).toHaveBeenCalledOnce();
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(row()).toBeNull();
    cleanup();
    // Another visit in a browser tab knows it too, until Chrome offers again.
    await show({ coarse: true });
    expect(row()).toBeNull();
    act(() => void window.dispatchEvent(new Event('beforeinstallprompt')));
    expect(row()).not.toBeNull();
  });

  it('shows the steps when Chrome refuses to ask', async () => {
    await show({ coarse: true });
    const prompt = () => Promise.reject(new Error('used'));
    act(
      () => void window.dispatchEvent(Object.assign(new Event('beforeinstallprompt'), { prompt })),
    );
    await act(() => {
      fireEvent.click(row()!);
      return Promise.resolve();
    });
    fireEvent.click(row()!);
    expect(screen.getByRole('dialog')).toBeInTheDocument();
  });

  it('on an iPhone shows two steps, and the copying once someone has played', async () => {
    await show({ standalone: false, touch: 5, coarse: true });
    fireEvent.click(row()!);
    expect(within(screen.getByRole('dialog')).getAllByRole('listitem')).toHaveLength(2);
    cleanup();

    setLearnerMeta({ stars: 9 });
    const writeText = vi.fn((_text: string) => Promise.resolve());
    Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true });
    await show({ standalone: false, touch: 5, coarse: true });
    fireEvent.click(row()!);
    expect(within(screen.getByRole('dialog')).getAllByRole('listitem')).toHaveLength(4);
    fireEvent.click(screen.getByRole('button', { name: 'Kopeeri mänguseis' }));
    expect(await screen.findByRole('button', { name: 'Kopeeritud' })).toBeInTheDocument();
    expect(readSave(writeText.mock.calls[0]![0])?.store).toContain('"stars":9');

    writeText.mockRejectedValueOnce(new Error('refused'));
    fireEvent.click(screen.getByRole('button', { name: 'Kopeeritud' }));
    await waitFor(() =>
      expect(screen.getByRole('status')).toHaveTextContent('Kopeerida ei saanud'),
    );
  });

  it("fetches what is at the old address before Chrome's question too", async () => {
    vi.doMock('../../../move/detour', () => ({ leaveForOldProgress: () => true }));
    await show({ coarse: true });
    vi.doUnmock('../../../move/detour');
    const prompt = vi.fn(() => Promise.resolve({ outcome: 'accepted' }));
    act(
      () => void window.dispatchEvent(Object.assign(new Event('beforeinstallprompt'), { prompt })),
    );
    fireEvent.click(row()!);
    expect(prompt).not.toHaveBeenCalled();
  });

  it('has the steps open after the trip to the old address', async () => {
    vi.doMock('../../../move/detour', () => ({ leaveForOldProgress: () => true }));
    await show({ standalone: false, touch: 5, coarse: true });
    vi.doUnmock('../../../move/detour');
    fireEvent.click(row()!);
    expect(screen.queryByRole('dialog')).toBeNull();
    cleanup();

    await show({ standalone: false, touch: 5, coarse: true });
    fireEvent.click(screen.getByRole('button', { name: 'Sulge' }));
    cleanup();
    await show({ standalone: false, touch: 5, coarse: true });
    expect(screen.queryByRole('dialog')).toBeNull();
  });
});
