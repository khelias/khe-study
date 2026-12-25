import React from 'react';
import { Link } from 'react-router-dom';

/** A way to another page: its picture on a round button, and its name small under it. */
export const Way: React.FC<{
  to: string;
  label: string;
  onGo: () => void;
  children: React.ReactNode;
}> = ({ to, label, onGo, children }) => (
  <Link
    to={to}
    onClick={onGo}
    className="pointer-events-auto flex w-20 flex-col items-center gap-2.5"
  >
    <span className="ui-sign size-[68px]">{children}</span>
    <span className="whitespace-nowrap rounded-full bg-surface px-2.5 text-[15px] font-bold leading-6">
      {label}
    </span>
  </Link>
);
