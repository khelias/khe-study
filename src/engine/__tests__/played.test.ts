import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { renderHook } from '@testing-library/react';
import { APP_KEY, GAME_CONFIG } from '../../games/data';
import '../../games/registrations';
import { useRoundFlow } from '../../hooks/useRoundFlow';
import { useGameStore } from '../../stores/gameStore';
import { usePlaySessionStore } from '../../stores/playSessionStore';
import { startSitting, tellPlayed } from '../played';

const fetched = vi.fn(() => Promise.resolve(new Response()));
const lines = () => fetched.mock.calls.map((call) => String((call as unknown[])[0]));
const session = () => usePlaySessionStore.getState();
const MINUTE = 60_000;

/** A round of letters with one right answer in it, or with none. */
const begin = (answered = true) => {
  session().startGame('letter_match');
  session().setProblem({ type: 'letter_match', uid: 'a' } as never);
  if (answered) session().recordRoundAnswer(true);
};
const finish = () => {
  while (session().round?.status === 'playing') session().recordRoundAnswer(true);
  renderHook(() => useRoundFlow()).result.current.finishRound(session().round!);
};

describe('what is played', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.stubGlobal('fetch', fetched);
    fetched.mockClear();
    useGameStore.getState().resetGame();
    useGameStore.getState().setSharesPlay(true);
    session().resetSessionState();
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  it('posts the game, level, minutes and ending, and no more than an hour', () => {
    tellPlayed('letter_match', 3, 2 * MINUTE, 'reached');
    tellPlayed('letter_match', 3, 500 * MINUTE, 'lost');
    expect(fetched).toHaveBeenNthCalledWith(1, '/played/letter_match/3/2/reached', {
      method: 'POST',
      keepalive: true,
    });
    expect(lines()[1]).toBe('/played/letter_match/3/60/lost');
  });

  it('has names the server takes, for every game', () => {
    for (const id of Object.keys(GAME_CONFIG)) expect(id).toMatch(/^[a-z0-9_]{1,40}$/);
  });

  it('says nothing until a parent allows it, nor after a reset', () => {
    useGameStore.getState().resetGame();
    begin();
    session().returnToMenu();
    useGameStore.getState().setSharesPlay(true);
    useGameStore.getState().resetGame();
    tellPlayed('letter_match', 1, 0, 'left');
    expect(fetched).not.toHaveBeenCalled();
  });

  it('says a round reached once, and nothing on leaving its end', () => {
    begin();
    vi.advanceTimersByTime(3 * MINUTE);
    finish();
    session().returnToMenu();
    expect(lines()).toEqual(['/played/letter_match/1/3/reached']);
  });

  it('says a lost round', () => {
    begin();
    for (let i = 0; i < 3; i++) renderHook(() => useRoundFlow()).result.current.failTask();
    expect(lines()).toEqual(['/played/letter_match/1/0/lost']);
  });

  it('tells a round left with something done from one only looked at', () => {
    begin(false);
    session().returnToMenu();
    begin();
    session().returnToMenu();
    expect(lines()).toEqual(['/played/letter_match/1/0/looked', '/played/letter_match/1/0/left']);
  });

  it('gives three lines for a round left, taken up and reached, with each sitting its own minutes', () => {
    begin();
    vi.advanceTimersByTime(5 * MINUTE);
    session().returnToMenu();
    vi.advanceTimersByTime(30 * MINUTE);
    session().startGame('letter_match');
    vi.advanceTimersByTime(2 * MINUTE);
    finish();
    expect(lines()).toEqual([
      '/played/letter_match/1/5/left',
      '/played/letter_match/1/0/resumed',
      '/played/letter_match/1/2/reached',
    ]);
  });

  it('gives a level change the level that was left', () => {
    // Level 2 has to have been reached before it can be left or chosen.
    const { recordRoundResult } = useGameStore.getState();
    recordRoundResult('letter_match', 1, true, true);
    useGameStore.getState().setLevel('letter_match', 2);
    begin();
    session().changeLevel(1);
    expect(lines()).toEqual(['/played/letter_match/2/0/left']);
  });

  it('gives an endless game the level 0', () => {
    session().startGame('word_cascade', { endless: true });
    session().returnToMenu();
    expect(lines()).toEqual(['/played/word_cascade/0/0/looked']);
  });

  it('gives a game without levels the level 0, whatever class the child is in', () => {
    useGameStore.getState().setSchoolStage(3);
    session().startGame('addition_fact_drill_within_20');
    session().returnToMenu();
    expect(lines()).toEqual(['/played/addition_fact_drill_within_20/0/0/looked']);
  });

  it('counts a wrong try that cost nothing as something done', () => {
    begin(false);
    session().noteMiss();
    session().returnToMenu();
    expect(lines()).toEqual(['/played/letter_match/1/0/left']);
  });

  it('takes a consent back that another tab took back', () => {
    const saved = JSON.stringify({ state: { sharesPlay: false }, version: 23 });
    localStorage.setItem(APP_KEY, saved);
    window.dispatchEvent(new StorageEvent('storage', { key: APP_KEY, newValue: saved }));
    expect(useGameStore.getState().sharesPlay).toBe(false);
  });

  it('leaves a track of Lallipall to its view', () => {
    session().startGame('lallipall');
    session().recordRoundAnswer(true);
    session().returnToMenu();
    expect(fetched).not.toHaveBeenCalled();
  });

  it('tells a sitting on a track once, and none of a visit for its crate', () => {
    const won = startSitting('lallipall', 4);
    won.threw();
    won.won();
    won.leave();
    const visit = startSitting('lallipall', 4);
    visit.visit();
    visit.leave();
    expect(lines()).toEqual(['/played/lallipall/4/0/reached']);
  });
});
