/**
 * The signs children know from other games: play, next, again, home, pause. A round button in the
 * sun's colour is the one to press; a white one is a way elsewhere. The label is for a screen reader.
 */
import React from 'react';
import {
  Check,
  ChevronLeft,
  ChevronRight,
  FastForward,
  Home,
  Pause,
  Play,
  RotateCcw,
} from 'lucide-react';

const SIGNS = {
  play: Play,
  next: FastForward,
  again: RotateCcw,
  home: Home,
  pause: Pause,
  done: Check,
  before: ChevronLeft,
  after: ChevronRight,
} as const;

export type SignName = keyof typeof SIGNS;

/** These are shapes, the rest are strokes. */
const FILLED: ReadonlySet<SignName> = new Set(['play', 'next', 'pause']);

export const Sign: React.FC<{ name: SignName; size: number }> = ({ name, size }) => {
  const Icon = SIGNS[name];
  const filled = FILLED.has(name);
  return (
    <Icon
      size={size}
      strokeWidth={filled ? 2 : 3}
      fill={filled ? 'currentColor' : 'none'}
      aria-hidden
      // A triangle looks centred a little to the right of its box.
      style={name === 'play' ? { transform: `translateX(${size * 0.06}px)` } : undefined}
    />
  );
};

interface SignButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  sign: SignName;
  label: string;
  /** The button's width and height. */
  size?: number;
  /** The one to press next. */
  main?: boolean;
}

export const SignButton: React.FC<SignButtonProps> = ({
  sign,
  label,
  size = 68,
  main = false,
  className = '',
  ...rest
}) => (
  <button
    type="button"
    aria-label={label}
    className={`ui-sign ${main ? 'ui-sign-main' : ''} ${className}`}
    style={{ width: size, height: size }}
    {...rest}
  >
    <Sign name={sign} size={size * 0.46} />
  </button>
);
