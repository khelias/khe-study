import { createElement } from 'react';
import {
  Clock3,
  DoorOpen,
  Equal,
  Eye,
  Hourglass,
  Lightbulb,
  Music,
  Palette,
  Puzzle,
  Route,
  Ruler,
  Spline,
  Target,
  Type,
  Waves,
  Wind,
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
  outline: Palette,
  place: Puzzle,
  guide: Route,
  connect: Spline,
  show_sum: Equal,
  hold_magpie: Hourglass,
  blow_leaves: Wind,
  set_hour: Clock3,
  show_rest: Ruler,
  show_place: Music,
};

export function HintIcon({ id, ...props }: LucideProps & { id: string }) {
  return createElement(HINT_ICONS[id] ?? Lightbulb, props);
}
