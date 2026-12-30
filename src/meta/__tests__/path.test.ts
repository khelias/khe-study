import { describe, expect, it } from 'vitest';
import { STAGE } from '../../learner';
import {
  completeSlot,
  dealPath,
  filledBy,
  isOpenFree,
  isPathDone,
  localDay,
  nextAfterRound,
  nextSlot,
  openSlotOf,
  parsePathSlot,
  pathAfterFocus,
  pickPath,
  previousDay,
  refocusPath,
  type PathCandidate,
  waitingPath,
  type PathLearner,
} from '../path';
import { createLearnerMeta } from '../learnerMeta';
import { createCamps } from '../camps';
import { GUESTS, NO_GUESTS, type Guests } from '../guests';
import { everyThing } from './full';
import type { GamePath, LearnerMeta } from '../types';

const candidates: PathCandidate[] = [
  {
    gameId: 'word_builder',
    mechanicId: 'word_builder',
    subject: 'language',
    skillIds: ['vocab'],
    needsReading: true,
  },
  {
    gameId: 'letter_match',
    mechanicId: 'letter_match',
    subject: 'language',
    skillIds: ['vocab'],
    needsReading: false,
  },
  {
    gameId: 'addition_snake',
    sums: true,
    mechanicId: 'addition_snake',
    subject: 'math',
    skillIds: ['add20'],
    needsReading: false,
  },
  {
    gameId: 'balance_scale',
    sums: true,
    mechanicId: 'balance_scale',
    subject: 'math',
    skillIds: ['equations'],
    needsReading: false,
  },
  {
    gameId: 'pattern',
    mechanicId: 'pattern',
    subject: 'logic',
    skillIds: ['patterns'],
    needsReading: false,
  },
  {
    gameId: 'robo_path',
    mechanicId: 'robo_path',
    subject: 'logic',
    skillIds: ['sequencing'],
    needsReading: false,
  },
  {
    gameId: 'memory_math',
    sums: true,
    mechanicId: 'memory_math',
    subject: 'memory',
    skillIds: ['memory'],
    needsReading: false,
  },
];
const subjectOf = (gameId: string) => candidates.find((c) => c.gameId === gameId)!.subject;

const learner = (overrides: Partial<PathLearner> = {}): PathLearner => ({
  id: 'mia',
  skills: {},
  focus: null,
  lastDays: {},
  recent: [],
  sets: 0,
  ...overrides,
});

describe('localDay', () => {
  it('turns at local midnight', () => {
    const [y, m, d] = [2026, 10, 28];
    expect(localDay(new Date(y, m, d, 23, 59).getTime())).toBe('2026-11-28');
    expect(localDay(new Date(y, m, d + 1, 0, 0).getTime())).toBe('2026-11-29');
    expect(previousDay('2026-12-01')).toBe('2026-11-30');
    expect(previousDay('2027-01-01')).toBe('2026-12-31');
  });
});

describe('pickPath', () => {
  it('gives a learner with no answers yet three games from three subjects', () => {
    const path = pickPath(learner(), candidates, '2026-11-28');
    expect(path).toHaveLength(3);
    expect(new Set(path.map(subjectOf)).size).toBe(3);
  });

  it('has at most one game of sums, and never first', () => {
    const sums = (path: string[]) =>
      path.map((id) => !!candidates.find((c) => c.gameId === id)!.sums);
    const weak = { add20: { attempts: 10, correct: 1 }, equations: { attempts: 10, correct: 2 } };
    for (let i = 1; i <= 28; i++) {
      for (const stage of [STAGE.kindergarten, STAGE.grade1]) {
        const day = `2026-12-${String(i).padStart(2, '0')}`;
        const path = sums(pickPath(learner({ stage, skills: i % 2 ? weak : {} }), candidates, day));
        expect(path).toHaveLength(3);
        expect(path[0]).toBe(false);
        expect(path.filter(Boolean).length).toBeLessThanOrEqual(1);
      }
    }
  });

  it('takes sums when a parent asks for them, or when there is nothing else', () => {
    const focus = { kind: 'subject', subject: 'math' } as const;
    const path = pickPath(learner({ focus }), candidates, '2026-11-28');
    expect([...path.slice(0, 2)].sort()).toEqual(['addition_snake', 'balance_scale']);
    expect(['pattern', 'robo_path', 'letter_match', 'word_builder']).toContain(path[2]);
    const onlySums = candidates.filter((c) => c.sums);
    expect(pickPath(learner(), onlySums, '2026-11-28')).toHaveLength(3);
  });

  it('stays the same until one more is finished, and differs between learners and days', () => {
    const day = pickPath(learner(), candidates, '2026-11-28');
    expect(pickPath(learner(), candidates, '2026-11-28')).toEqual(day);
    const days = ['2026-11-29', '2026-11-30', '2026-12-01', '2026-12-02'].map((d) =>
      pickPath(learner(), candidates, d).join(),
    );
    const others = ['ott', 'eva', 'uku', 'liis'].map((id) =>
      pickPath(learner({ id }), candidates, '2026-11-28').join(),
    );
    const later = [1, 2, 3, 4].map((sets) =>
      pickPath(learner({ sets }), candidates, '2026-11-28').join(),
    );
    expect(new Set([day.join(), ...later]).size).toBeGreaterThan(1);
    expect(new Set([day.join(), ...days]).size).toBeGreaterThan(1);
    expect(new Set([day.join(), ...others]).size).toBeGreaterThan(1);
  });

  it('has a game for the weakest skill, while the rest are games longest away', () => {
    const skills = {
      add20: { attempts: 10, correct: 3 },
      patterns: { attempts: 10, correct: 5 },
      memory: { attempts: 2, correct: 0 },
    };
    const path = (lastDays = {}, sets = 0) =>
      pickPath(learner({ skills, lastDays, sets }), candidates, '2026-11-28');
    // Sums never begin a day.
    expect(path()[1]).toBe('addition_snake');
    // It rests for some days, and the next weakest comes.
    expect(path({ addition_snake: '2026-11-27' })[0]).toBe('pattern');
    expect(path({ addition_snake: '2026-11-25' })[1]).toBe('addition_snake');
    // Every second path other sums that have waited for long come in its place.
    const recently = Object.fromEntries(candidates.map((c) => [c.gameId, '2026-11-24']));
    const waited = { ...recently, memory_math: '2026-11-14' };
    expect(path(waited, 1)).toContain('memory_math');
    expect(path(waited, 1)).not.toContain('addition_snake');
    expect(path(waited, 2)).toContain('addition_snake');
    expect(path(recently, 1)).toContain('addition_snake');
  });

  it('brings nothing that is too hard for a child, unless a parent asks for it', () => {
    const hard = candidates.map((c) =>
      c.subject === 'math' ? { ...c, suitsFrom: STAGE.grade2 } : c,
    );
    const on = (more: Partial<PathLearner>) => pickPath(learner(more), hard, '2026-11-28');
    expect(on({ stage: 2 }).map(subjectOf)).not.toContain('math');
    const older = [0, 1, 2, 3, 4].flatMap((sets) => on({ stage: 3, sets }));
    expect(older.map(subjectOf)).toContain('math');
    const focus = { kind: 'subject', subject: 'math' } as const;
    expect(on({ stage: 2, focus }).slice(0, 2).map(subjectOf)).toEqual(['math', 'math']);
  });

  it('begins for a learner whose stage is not known with what the youngest can play', () => {
    const hard = candidates.map((c) =>
      c.subject === 'math' ? { ...c, suitsFrom: STAGE.grade2 } : c,
    );
    const all = Array.from({ length: 9 }, (_, i) =>
      pickPath(learner(), hard, `2026-12-0${i + 1}`),
    ).flat();
    expect(all.map(subjectOf)).not.toContain('math');
    expect(all).not.toContain('word_builder');
    // What a parent asks for comes all the same.
    const focus = { kind: 'skill', skillId: 'vocab' } as const;
    expect(pickPath(learner({ focus }), hard, '2026-11-28')).toContain('word_builder');
  });

  it('takes two rounds from a focus and one from elsewhere', () => {
    const subject = pickPath(
      learner({ focus: { kind: 'subject', subject: 'math' } }),
      candidates,
      '2026-11-28',
    );
    expect(subject.slice(0, 2).map(subjectOf)).toEqual(['math', 'math']);
    expect(subjectOf(subject[2]!)).not.toBe('math');

    const skill = pickPath(
      learner({ focus: { kind: 'skill', skillId: 'vocab' } }),
      candidates,
      '2026-11-28',
    );
    expect(skill.slice(0, 2).sort()).toEqual(['letter_match', 'word_builder']);
  });

  it('takes one round from a focus once a path has been finished that day', () => {
    const focus = { kind: 'subject', subject: 'math' } as const;
    const lastDays = { addition_snake: '2026-11-28' };
    const later = pickPath(learner({ focus, lastDays }), candidates, '2026-11-28');
    expect(later.map(subjectOf).filter((subject) => subject === 'math')).toEqual(['math']);
    expect(later[0]).toBe('balance_scale');
    const nextDay = pickPath(learner({ focus, lastDays }), candidates, '2026-11-29');
    expect(nextDay.slice(0, 2).map(subjectOf)).toEqual(['math', 'math']);
  });

  it('goes by the order within a day when every game was played in it', () => {
    const day = '2026-11-28';
    const free = candidates.filter((c) => !c.sums);
    const recent = ['robo_path', 'letter_match', 'pattern', 'word_builder'];
    const lastDays = Object.fromEntries(recent.map((id) => [id, day]));
    expect(pickPath(learner({ lastDays, recent }), free, day).slice(0, 2)).toEqual([
      'robo_path',
      'letter_match',
    ]);
  });

  it('takes the two of a focus from different families, if it has them', () => {
    const snakes = ['a', 'b', 'c'].map((id) => ({
      ...candidates[2]!,
      gameId: `${id}_snake`,
      mechanicId: 'snake',
    }));
    const focus = { kind: 'subject', subject: 'math' } as const;
    const lastDays = { balance_scale: '2026-11-27' };
    const path = pickPath(learner({ focus, lastDays }), [...snakes, candidates[3]!], '2026-11-28');
    expect(path).toContain('balance_scale');
  });

  it('leaves out games that need reading for a learner under 7', () => {
    const young = learner({ stage: 0, focus: { kind: 'skill', skillId: 'vocab' } });
    for (const day of ['2026-11-28', '2026-11-29', '2026-11-30']) {
      expect(pickPath(young, candidates, day)).not.toContain('word_builder');
    }
    expect(pickPath(young, candidates, '2026-11-28')).toContain('letter_match');
  });
});

describe('completeSlot', () => {
  const from = (meta: LearnerMeta, camps = createCamps()) => ({ meta, camps, guests: NO_GUESTS });
  const day = '2026-11-28';
  const start = () => {
    const path = dealPath(learner(), candidates, day);
    return { meta: { ...createLearnerMeta(), path }, path };
  };

  it('fills a slot only for its own game, once', () => {
    const { meta, path } = start();
    const game = path.slots[0]!.gameId;
    expect(completeSlot(from(meta), 0, 'other_game', day)).toBeNull();
    expect(completeSlot(from(createLearnerMeta()), 0, game, day)).toBeNull();

    const first = completeSlot(from(meta), 0, game, day)!;
    expect(first.brings).toBeNull();
    expect(first.camps).toEqual(createCamps());
    expect(nextSlot(first.meta.path!)).toBe(1);
    expect(completeSlot(first, 0, game, day)).toBeNull();
  });

  it('finishes the path on the last slot, over midnight too, and brings a pick', () => {
    const { path, ...begun } = start();
    let meta: LearnerMeta = begun.meta;
    let camps = createCamps();
    for (const [slot, { gameId }] of path.slots.entries()) {
      const result = completeSlot({ meta, camps, guests: NO_GUESTS }, slot, gameId, '2026-11-29')!;
      ({ meta, camps } = result);
      expect(result.brings).toBe(slot === 2 ? 'pick' : null);
    }
    expect(isPathDone(meta.path!)).toBe(true);
    const games = path.slots.map(({ gameId }) => gameId);
    expect(camps).toMatchObject({ owed: 1, sets: 1, recent: games });
    expect(meta.pathDays).toEqual(Object.fromEntries(games.map((id) => [id, '2026-11-29'])));
    expect(meta.album).toEqual([]);
  });

  it('keeps the rounds done when the focus changes and refills the open ones', () => {
    const { meta, path } = start();
    const done = completeSlot(from(meta), 0, path.slots[0]!.gameId, day)!.meta.path!;
    const refocused = refocusPath(done, ['balance_scale', 'addition_snake', 'pattern']);
    expect(refocused.slots[0]).toEqual(done.slots[0]);
    expect(refocused.slots.slice(1).some((s) => s.done)).toBe(false);
    expect(refocused.slots.slice(1).map((s) => s.gameId)).not.toContain(done.slots[0]!.gameId);
  });
});

describe('pathAfterFocus', () => {
  it('counts a finished game of sums when it picks the open rounds again', () => {
    for (let i = 1; i <= 28; i++) {
      const day = `2026-12-${String(i).padStart(2, '0')}`;
      const path: GamePath = {
        day,
        slots: [
          { gameId: 'addition_snake', done: true },
          { gameId: 'balance_scale', done: false },
          { gameId: 'memory_math', done: false },
        ],
      };
      const after = pathAfterFocus({ ...createLearnerMeta(), path }, learner(), candidates, day)!;
      const open = after.slots
        .slice(1)
        .map((slot) => candidates.find((c) => c.gameId === slot.gameId)!);
      expect(open.some((c) => c.sums)).toBe(false);
    }
  });
});

describe('pathAfterFocus on another day', () => {
  const focus = { kind: 'subject', subject: 'math' } as const;
  const path = (done: boolean): GamePath => ({
    day: '2026-11-28',
    slots: ['pattern', 'letter_match', 'robo_path'].map((gameId, i) => ({
      gameId,
      done: done || i === 0,
    })),
  });

  it('changes the open rounds of a path dealt yesterday, and never a finished one', () => {
    const meta = { ...createLearnerMeta(), path: path(false) };
    const after = pathAfterFocus(meta, learner({ focus }), candidates, '2026-11-29')!;
    expect(after.slots[0]).toEqual({ gameId: 'pattern', done: true });
    expect(after.slots.slice(1).map((s) => subjectOf(s.gameId))).toEqual(['math', 'math']);

    const finished = { ...createLearnerMeta(), path: path(true) };
    expect(pathAfterFocus(finished, learner({ focus }), candidates, '2026-11-29')).toBe(
      finished.path,
    );
  });
});

describe('nextAfterRound', () => {
  const path: GamePath = {
    day: '2026-11-28',
    slots: [
      { gameId: 'pattern', done: true },
      { gameId: 'robo_path', done: false },
      { gameId: 'memory_math', done: false },
    ],
  };
  const round = { path, pathSlot: 0, reached: true, filled: true, pathDone: false };

  it("leads a filled slot to the path's next round and a finished path home", () => {
    expect(nextAfterRound(round)).toEqual({ kind: 'slot', slot: 1, gameId: 'robo_path' });
    expect(nextAfterRound({ ...round, pathDone: true })).toEqual({ kind: 'home' });
  });

  it('plays a lost path round again on its slot, and a picker round with none', () => {
    expect(nextAfterRound({ ...round, pathSlot: 1, reached: false, filled: false })).toEqual({
      kind: 'again',
      pathSlot: 1,
    });
    expect(nextAfterRound({ ...round, pathSlot: null, filled: false })).toEqual({
      kind: 'again',
      pathSlot: null,
    });
  });

  it('reads a slot only within the path from its address', () => {
    expect(parsePathSlot('2')).toBe(2);
    expect(parsePathSlot('3')).toBeNull();
    expect(parsePathSlot('x')).toBeNull();
    expect(parsePathSlot(null)).toBeNull();
  });
});

describe('openSlotOf', () => {
  it('finds where a game still waits, and nothing for one that is done or not on the path', () => {
    const slots = [
      { gameId: 'pattern', done: true },
      { gameId: 'robo_path', done: false },
      { gameId: 'pattern', done: false },
      { gameId: 'battlelearn', done: true },
    ];
    const path = { day: '2026-12-25', slots };
    expect(openSlotOf(path, 'pattern')).toBe(2);
    expect(openSlotOf(path, 'battlelearn')).toBeNull();
    expect(openSlotOf(path, 'time_match')).toBeNull();
    expect(openSlotOf(null, 'pattern')).toBeNull();
  });
});

describe('waitingPath', () => {
  const [before, today] = ['2026-11-27', '2026-11-28'];
  const focus = { kind: 'subject', subject: 'math' } as const;
  const meta = (path: GamePath | null): LearnerMeta => ({ ...createLearnerMeta(), path });
  const math = (path: GamePath) =>
    path.slots.filter(
      ({ gameId }) => candidates.find((c) => c.gameId === gameId)?.subject === 'math',
    );

  it('keeps an open path over midnight', () => {
    const path = dealPath(learner(), candidates, before);
    expect(waitingPath(meta(path), learner(), candidates, today)).toBe(path);
  });

  it('gives the first path of every day two games of the focus, also when it was dealt the day before', () => {
    const lastDays = { word_builder: before };
    const dealt = dealPath(learner({ focus, lastDays }), candidates, before);
    expect(math(dealt)).toHaveLength(1);
    const morning = waitingPath(meta(dealt), learner({ focus, lastDays }), candidates, today);
    expect(math(morning)).toHaveLength(2);
    expect(waitingPath(meta(morning), learner({ focus, lastDays }), candidates, today)).toBe(
      morning,
    );
  });

  describe('for a child who is new here', () => {
    const isNew = learner({ first: 'pattern' });
    const games = (path: GamePath) => path.slots.map(({ gameId }) => gameId);
    const other = {
      day: today,
      slots: ['letter_match', 'balance_scale', 'pattern'].map((gameId) => ({
        gameId,
        done: false,
      })),
    };

    it('begins with the first game, also in place of a path nobody has begun', () => {
      const path = waitingPath(meta(null), isNew, candidates, today);
      expect(games(path)[0]).toBe('pattern');
      expect(new Set(games(path)).size).toBe(3);
      expect(waitingPath(meta(path), isNew, candidates, today)).toBe(path);
      expect(games(waitingPath(meta(other), isNew, candidates, today))[0]).toBe('pattern');
    });

    it('keeps a path that is begun, and one where the game cannot be played', () => {
      const begun = { ...other, slots: other.slots.map((s, i) => ({ ...s, done: i === 0 })) };
      expect(waitingPath(meta(begun), isNew, candidates, today)).toBe(begun);
      const none = learner({ first: 'gone' });
      expect(waitingPath(meta(other), none, candidates, today)).toBe(other);
    });

    it("lets a parent's focus go first", () => {
      const path = waitingPath(meta(null), { ...isNew, focus }, candidates, today);
      expect(games(path)[0]).not.toBe('pattern');
      expect(math(path)).toHaveLength(2);
    });
  });

  it('leaves a path that is begun as it is', () => {
    const { slots } = dealPath(learner({ focus }), candidates, before);
    const path = { day: before, slots: slots.map((s, i) => ({ ...s, done: i === 0 })) };
    expect(waitingPath(meta(path), learner({ focus }), candidates, today)).toBe(path);
  });

  it('gives the place of a game that is gone to another', () => {
    const { slots } = dealPath(learner(), candidates, today);
    const path = {
      day: today,
      slots: [{ ...slots[0]!, done: true }, slots[1]!, { gameId: 'gone', done: false }],
    };
    const mended = waitingPath(meta(path), learner(), candidates, today);
    expect(mended.slots[0]).toEqual(path.slots[0]);
    expect(mended.slots.map((s) => s.gameId)).not.toContain('gone');
  });
});

describe('the free place', () => {
  const day = '2026-12-26';
  const after = learner({ sets: 1 });
  const holds = (path: GamePath, guests = NO_GUESTS, camps = createCamps()) => ({
    meta: { ...createLearnerMeta(), path },
    camps,
    guests,
  });

  it('is the third one from the second set on, and takes nothing from the others', () => {
    expect(dealPath(learner(), candidates, day).slots.some(isOpenFree)).toBe(false);
    const { slots } = dealPath(after, candidates, day);
    expect(slots.map(isOpenFree)).toEqual([false, false, true]);
    expect(slots.map((s) => s.gameId)).toEqual(pickPath(after, candidates, day));
  });

  it('is filled by any game, but only by a round begun for it', () => {
    const path = dealPath(after, candidates, day);
    const dealt = path.slots[2]!.gameId;
    expect(openSlotOf(path, dealt)).toBeNull();
    expect(filledBy(path, dealt, null)).toBeNull();
    expect(filledBy(path, 'other_game', 2)).toBe(2);
    // Begun for a place that is not free: where the game itself waits.
    expect(filledBy(path, path.slots[0]!.gameId, 1)).toBe(0);

    const { slots } = completeSlot(holds(path), 2, 'other_game', day)!.meta.path!;
    expect(slots[2]).toEqual({ gameId: 'other_game', done: true, free: true });
    expect(filledBy({ day, slots }, 'other_game', 2)).toBeNull();
  });

  it('is where the big button leads when it is next, and "again" leaves it open', () => {
    const [first, second, free] = dealPath(after, candidates, day).slots;
    const path = { day, slots: [{ ...first!, done: true }, { ...second!, done: true }, free!] };
    const next = (reached: boolean) =>
      nextAfterRound({ path, pathSlot: 1, reached, filled: reached, pathDone: false });
    expect(next(true)).toEqual({ kind: 'choose', slot: 2 });
    expect(next(false).kind).not.toBe('choose');
    expect(filledBy(path, second!.gameId, 1)).toBeNull();
  });

  it('stays free when the focus changes, and what was played there takes no game from the rest', () => {
    const path = dealPath(after, candidates, day);
    const refocused = refocusPath(path, ['balance_scale', 'letter_match', 'word_builder']);
    expect(refocused.slots.map((s) => !!s.free)).toEqual([false, false, true]);
    const played = completeSlot(holds(path), 2, 'balance_scale', day)!.meta.path!;
    const again = refocusPath(played, ['balance_scale', 'letter_match', 'word_builder']);
    expect(again.slots.map((s) => s.gameId)).toEqual([
      'balance_scale',
      'letter_match',
      'balance_scale',
    ]);
  });

  it("leaves a parent's focus its two places, also when it changes in the middle of a set", () => {
    const focus = { kind: 'subject', subject: 'math' } as const;
    const math = (path: GamePath) =>
      path.slots.map(
        ({ gameId }) => candidates.find((one) => one.gameId === gameId)?.subject === 'math',
      );
    const focused = dealPath({ ...after, focus, lastDays: {} }, candidates, day);
    expect(math(focused).slice(0, 2)).toEqual([true, true]);
    expect(focused.slots.map(isOpenFree)).toEqual([false, false, true]);

    // The child has already chosen a game of sums itself; it is none of the focus's two.
    const played = completeSlot(holds(dealPath(after, candidates, day)), 2, 'balance_scale', day)!;
    const again = pathAfterFocus({ ...played.meta, focus }, { ...after, focus }, candidates, day)!;
    expect(math(again)).toEqual([true, true, true]);
    expect(again.slots[2]).toEqual({ gameId: 'balance_scale', done: true, free: true });
  });

  it('remembers the game that was played there', () => {
    let now = holds(dealPath(after, candidates, day));
    for (const slot of [0, 1])
      now = completeSlot(now, slot, now.meta.path.slots[slot]!.gameId, day)! as typeof now;
    const done = completeSlot(now, 2, 'chosen', day)!;
    expect(done.meta.pathDays.chosen).toBe(day);
    expect(done.camps.recent).toContain('chosen');
  });

  it('brings a guest to ask once the camps are full, and stars after the last one', () => {
    const camps = { ...createCamps(), things: everyThing };
    const finish = (guests: Guests) => {
      let now = holds(dealPath(after, candidates, day), guests, camps);
      for (const slot of [0, 1])
        now = completeSlot(now, slot, now.meta.path.slots[slot]!.gameId, day)! as typeof now;
      return completeSlot(now, 2, 'chosen', day)!;
    };
    expect(finish(NO_GUESTS)).toMatchObject({ brings: 'guest', guests: { owed: 1 } });
    expect(finish({ here: GUESTS, owed: 0 })).toMatchObject({
      brings: 'stars',
      guests: { owed: 0 },
    });
  });
});
