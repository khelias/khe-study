import { createElement } from 'react';
import {
  DoorOpen,
  Equal,
  Eye,
  Lightbulb,
  Palette,
  Puzzle,
  Route,
  Spline,
  Target,
  Timer,
  Type,
  Waves,
  X,
  type LucideIcon,
  type LucideProps,
} from 'lucide-react';

/** The sign of each paid hint, by its id. */
const HINT_ICONS: Record<string, LucideIcon> = {
  eliminate: X,
  reveal: Target,
  reveal_empty: Waves,
  reveal_next: Type,
  reveal_pair: Eye,
  reveal_gate: DoorOpen,
  slow_time: Timer,
  outline: Palette,
  place: Puzzle,
  guide: Route,
  connect: Spline,
  show_sum: Equal,
};

export function HintIcon({ id, ...props }: LucideProps & { id: string }) {
  return createElement(HINT_ICONS[id] ?? Lightbulb, props);
}
