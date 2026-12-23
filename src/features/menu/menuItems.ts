import { CATEGORIES, GAME_CONFIG, MECHANICS } from '../../games/data';
import type { GameConfig, MechanicConfig } from '../../types/game';

export type MenuItem =
  | { kind: 'mechanic'; mechanic: MechanicConfig; packCount: number }
  | { kind: 'game'; game: GameConfig };

/**
 * A category's menu entries in GAME_CONFIG order, with the bindings that share a mechanic
 * grouped into one card where the first of them stands.
 */
function categoryItems(categoryId: string): MenuItem[] {
  const games = Object.values(GAME_CONFIG).filter((conf) => conf.category === categoryId);
  const items: MenuItem[] = [];
  const seenMechanics = new Set<string>();
  for (const game of games) {
    const mechanic = game.mechanic ? MECHANICS[game.mechanic] : undefined;
    if (!mechanic) {
      items.push({ kind: 'game', game });
    } else if (!seenMechanics.has(mechanic.id)) {
      seenMechanics.add(mechanic.id);
      const packCount = games.filter((c) => c.mechanic === mechanic.id).length;
      items.push({ kind: 'mechanic', mechanic, packCount });
    }
  }
  return items;
}

export const CATEGORY_ITEMS = Object.values(CATEGORIES)
  .map((category) => ({ category, items: categoryItems(category.id) }))
  .filter(({ items }) => items.length > 0);
