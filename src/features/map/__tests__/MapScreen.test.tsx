import { StrictMode } from 'react';
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom';
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { setLocale } from '../../../i18n';
import { CAMPS, createCamps, type CampPlace, type CampThing } from '../../../meta/camps';
import { SCENE } from '../../../components/scenes/fit';
import { useGameStore } from '../../../stores/gameStore';
import { mockMatchMedia, setCamps } from '../../../test/utils';
import { CampScreen } from '../CampScreen';
import { MapScreen } from '../MapScreen';

const Address = () => <p data-testid="address">{useLocation().pathname}</p>;

const renderAt = (path: string) =>
  render(
    <StrictMode>
      <MemoryRouter initialEntries={[path]}>
        <Address />
        <Routes>
          <Route path="/map" element={<MapScreen />} />
          <Route path="/map/:place" element={<CampScreen />} />
          <Route path="*" element={null} />
        </Routes>
      </MemoryRouter>
    </StrictMode>,
  );

const everything = (place: CampPlace): CampThing[] => [...CAMPS[place].small, CAMPS[place].big];
const camps = () => useGameStore.getState().activeLearnerProfile.camps;
const address = () => screen.getByTestId('address').textContent;

describe('the map of the river', () => {
  let trip: ReturnType<typeof vi.spyOn>;

  beforeEach(() => {
    vi.useFakeTimers();
    // happy-dom's own rejects a promise nobody holds when it is cancelled.
    trip = vi.spyOn(HTMLElement.prototype, 'animate').mockReturnValue({
      cancel: vi.fn(),
    } as unknown as Animation);
    setLocale('et');
    useGameStore.setState({ soundEnabled: false });
    setCamps(createCamps());
  });
  afterEach(() => {
    cleanup();
    vi.useRealTimers();
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it('shows only the way to the child’s own camp before any is full', () => {
    renderAt('/map');
    expect(screen.queryByTestId('map-summer')).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Mine laagrisse' }));
    expect(address()).toBe('/');
  });

  it('sails on once after a full camp, which can then be looked at', () => {
    setCamps({ things: { ...createCamps().things, summer: everything('summer') } });
    renderAt('/map');
    expect(screen.getByTestId('map').dataset.sailing).toBe('true');
    expect(screen.queryByRole('button', { name: 'Mine laagrisse' })).toBeNull();

    act(() => void vi.advanceTimersByTime(10_000));
    expect(camps().at).toBe(1);
    expect(screen.getByTestId('map').dataset.sailing).toBe('false');
    expect(screen.getByRole('button', { name: 'Mine laagrisse' })).toBeInTheDocument();

    fireEvent.click(screen.getByTestId('map-summer'));
    expect(address()).toBe('/map/summer');
    expect(document.querySelectorAll('[data-camp-thing]')).toHaveLength(8);
  });

  it('does not wait for the trip when less motion is asked for', () => {
    mockMatchMedia(true);
    setCamps({ things: { ...createCamps().things, summer: everything('summer') } });
    renderAt('/map');
    expect(trip).not.toHaveBeenCalled();
    act(() => void vi.advanceTimersByTime(1000));
    expect(camps().at).toBe(1);
  });

  it('keeps the trip for the next time when the child leaves during it', () => {
    setCamps({ things: { ...createCamps().things, summer: everything('summer') } });
    renderAt('/map').unmount();
    act(() => void vi.advanceTimersByTime(10_000));
    expect(camps().at).toBe(0);
  });

  it('lifts the mist off the last place', () => {
    const mist = () =>
      Number(/-?[\d.]+/.exec(screen.getByTestId('map-mist').style.transform)![0]) + SCENE.height;
    const { unmount } = renderAt('/map');
    const first = mist();
    unmount();
    const full = { summer: everything('summer'), autumn: everything('autumn') };
    setCamps({ things: { ...full, winter: everything('winter'), sea: [] }, at: 3 });
    renderAt('/map');
    expect(first).toBeGreaterThan(0);
    expect(mist()).toBe(0);
  });

  it.each(['summer', 'nowhere'])('goes back to the map from %s, no full camp', (place) => {
    renderAt(`/map/${place}`);
    expect(address()).toBe('/map');
  });
});
