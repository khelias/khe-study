import type { GameConfig } from '../../types/game';

/**
 * Fact Drill family — timed single-operator sprints. One mechanic (FactDrillView
 * + factDrill engine), eight bindings. Each binding carries
 * `sessionMode: 'continuous'`, which keeps the answer handler from
 * auto-generating the next problem: the race deals its own facts.
 */
const RACE_STAGE = {
  sums: true,
  barOver: true,
  tipSlot: 'top',
  showsFirstMove: true,
  arrivalMs: 1800,
} satisfies Partial<GameConfig>;

export const MULTIPLICATION_FACT_DRILL_1_5_CONFIG: GameConfig = {
  id: 'multiplication_fact_drill_1_5',
  title: 'KORRUTUSSPRINT 1–5',
  desc: 'Korrutustabel 1–5 kiires tempos',
  difficulty: 'medium',
  category: 'math',
  mechanic: 'fact_drill',
  drills: { sign: '×', to: 5 },
  sessionMode: 'continuous',
  ...RACE_STAGE,
};

export const MULTIPLICATION_FACT_DRILL_1_10_CONFIG: GameConfig = {
  id: 'multiplication_fact_drill_1_10',
  title: 'KORRUTUSSPRINT 1–10',
  desc: 'Korrutustabel 1–10 kiires tempos',
  difficulty: 'hard',
  category: 'math',
  mechanic: 'fact_drill',
  drills: { sign: '×', to: 10 },
  sessionMode: 'continuous',
  ...RACE_STAGE,
};

export const ADDITION_FACT_DRILL_WITHIN_20_CONFIG: GameConfig = {
  id: 'addition_fact_drill_within_20',
  title: 'LIITMISSPRINT 20',
  desc: 'Liitmine kuni 20 kiires tempos',
  difficulty: 'easy',
  category: 'math',
  mechanic: 'fact_drill',
  drills: { sign: '+', to: 20 },
  sessionMode: 'continuous',
  ...RACE_STAGE,
};

export const ADDITION_FACT_DRILL_WITHIN_100_CONFIG: GameConfig = {
  id: 'addition_fact_drill_within_100',
  title: 'LIITMISSPRINT 100',
  desc: 'Liitmine kuni 100 kiires tempos',
  difficulty: 'medium',
  category: 'math',
  mechanic: 'fact_drill',
  drills: { sign: '+', to: 100 },
  sessionMode: 'continuous',
  ...RACE_STAGE,
};

export const SUBTRACTION_FACT_DRILL_WITHIN_20_CONFIG: GameConfig = {
  id: 'subtraction_fact_drill_within_20',
  title: 'LAHUTUSSPRINT 20',
  desc: 'Lahutamine kuni 20 kiires tempos',
  difficulty: 'easy',
  category: 'math',
  mechanic: 'fact_drill',
  drills: { sign: '−', to: 20 },
  sessionMode: 'continuous',
  ...RACE_STAGE,
};

export const SUBTRACTION_FACT_DRILL_WITHIN_100_CONFIG: GameConfig = {
  id: 'subtraction_fact_drill_within_100',
  title: 'LAHUTUSSPRINT 100',
  desc: 'Lahutamine kuni 100 kiires tempos',
  difficulty: 'medium',
  category: 'math',
  mechanic: 'fact_drill',
  drills: { sign: '−', to: 100 },
  sessionMode: 'continuous',
  ...RACE_STAGE,
};

export const DIVISION_FACT_DRILL_1_5_CONFIG: GameConfig = {
  id: 'division_fact_drill_1_5',
  title: 'JAGAMISSPRINT 1–5',
  desc: 'Jagamine 1–5 kiires tempos',
  difficulty: 'medium',
  category: 'math',
  mechanic: 'fact_drill',
  drills: { sign: '÷', to: 5 },
  sessionMode: 'continuous',
  ...RACE_STAGE,
};

export const DIVISION_FACT_DRILL_1_10_CONFIG: GameConfig = {
  id: 'division_fact_drill_1_10',
  title: 'JAGAMISSPRINT 1–10',
  desc: 'Jagamine 1–10 kiires tempos',
  difficulty: 'hard',
  category: 'math',
  mechanic: 'fact_drill',
  drills: { sign: '÷', to: 10 },
  sessionMode: 'continuous',
  ...RACE_STAGE,
};
