import React, { useLayoutEffect } from 'react';

/** Hands a game's layout to the loop that moves its pieces past React, and paints what it changed. */
export function HandOver<Layout>({
  layout,
  layoutRef,
  paint,
  children,
}: {
  layout: Layout;
  layoutRef: React.RefObject<Layout | null>;
  paint?: () => void;
  children: React.ReactNode;
}) {
  useLayoutEffect(() => {
    layoutRef.current = layout;
    paint?.();
  });
  return children;
}
