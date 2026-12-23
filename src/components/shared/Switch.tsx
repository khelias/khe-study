import React from 'react';

interface SwitchProps {
  label: string;
  /** A drawn thing before the label. */
  icon?: React.ReactNode;
  checked: boolean;
  onToggle: () => void;
  className?: string;
}

/** A whole row that turns one thing on and off. */
export const Switch: React.FC<SwitchProps> = ({
  label,
  icon,
  checked,
  onToggle,
  className = '',
}) => (
  <button
    type="button"
    role="switch"
    aria-checked={checked}
    onClick={onToggle}
    className={`flex w-full items-center gap-3.5 text-left ${className}`}
  >
    {icon}
    <span className="min-w-0 flex-1">{label}</span>
    <span
      aria-hidden
      className={`relative h-[38px] w-16 shrink-0 rounded-full transition-colors duration-150 ${checked ? 'bg-study' : 'bg-rule-strong'}`}
    >
      <span
        className={`absolute left-1 top-1 h-[30px] w-[30px] rounded-full bg-surface transition-transform duration-150 ${checked ? 'translate-x-[26px]' : ''}`}
      />
    </span>
  </button>
);
