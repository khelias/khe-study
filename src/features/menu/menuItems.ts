import { cardOf, CATEGORIES, GAME_CONFIG } from '../../games/data';
import { suitsGame } from '../../games/pathCandidates';
import { STAGE, type SchoolStage } from '../../learner/schoolStage';
import { pickMenu, splitPacks, type Menu, type Packs } from '../../meta/picker';
import type { GameConfig, MechanicConfig } from '../../types/game';

/** A card of the picker: one game, or a mechanic with the packs that share it. */
export interface MenuItem {
  id: string;
  config: GameConfig | MechanicConfig;
  packs: readonly GameConfig[];
}

/** Every game by subject, each card where the first of its packs stands. */
export const MENU_ITEMS: readonly MenuItem[] = Object.keys(CATEGORIES).flatMap((categoryId) => {
  const packs = new Map<GameConfig | MechanicConfig, GameConfig[]>();
  for (const game of Object.values(GAME_CONFIG)) {
    if (game.category !== categoryId) continue;
    const card = cardOf(game) ?? game;
    packs.set(card, [...(packs.get(card) ?? []), game]);
  }
  return [...packs].map(([config, games]) => ({ id: config.id, config, packs: games }));
});

export const menuFor = (plays: Readonly<Record<string, number>>): Menu<MenuItem> =>
  pickMenu(MENU_ITEMS, ({ packs }) => packs.reduce((sum, { id }) => sum + (plays[id] ?? 0), 0));

const SIGNS = ['+', '−', '×', '÷'];
const signOrder = ({ drills }: GameConfig): number => (drills ? SIGNS.indexOf(drills.sign) : -1);

/**
 * A card's packs, the easier sums first: those for the child's school stage, and the others. A child too
 * young for them all gets those of the first stage that has any.
 */
export const packsFor = (
  packs: readonly GameConfig[],
  stage: SchoolStage | undefined,
): Packs<GameConfig> => {
  const soonest = Object.values(STAGE).find(
    (one) => one >= (stage ?? one) && packs.some(({ id }) => suitsGame(id, one)),
  );
  return splitPacks(
    [...packs].sort(
      (a, b) => signOrder(a) - signOrder(b) || (a.drills?.to ?? 0) - (b.drills?.to ?? 0),
    ),
    ({ id }) => suitsGame(id, stage === undefined ? stage : soonest),
  );
};
