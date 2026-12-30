import React, { useCallback } from 'react';

/** What the panel says; the focus comes to it when it asks something new. */
export const Says: React.FC<{ children: string; id?: string; asks?: boolean }> = ({
  children,
  id,
  asks = false,
}) => {
  const focus = useCallback((heading: HTMLElement | null) => heading?.focus(), []);
  return (
    <h2
      id={id}
      ref={asks ? focus : undefined}
      tabIndex={asks ? -1 : undefined}
      className="ui-heading outline-none max-[359px]:text-xl"
    >
      {children}
    </h2>
  );
};
