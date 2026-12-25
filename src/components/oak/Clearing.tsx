import React, { useEffect } from 'react';
import { CLEARING } from './pictures';

interface Fit {
  left: number;
  top: number;
  scale: number;
}

/** The clearing behind everything, laid by `fitClearing`; another picture of it has its measures. */
export const Clearing: React.FC<Fit & { url?: string }> = ({
  left,
  top,
  scale,
  url = CLEARING.url,
}) => (
  <img
    src={url}
    alt=""
    draggable={false}
    className="absolute left-0 top-0 max-w-none origin-top-left"
    style={{
      width: CLEARING.width,
      height: CLEARING.height,
      transform: `translate(${left}px, ${top}px) scale(${scale})`,
    }}
  />
);

/** A game on the clearing, whose layout is handed to the loop that moves its animals past React. */
export function OnClearing<Layout extends { clearing: Fit }>({
  layout,
  layoutRef,
  children,
}: {
  layout: Layout;
  layoutRef: React.RefObject<Layout | null>;
  children: React.ReactNode;
}) {
  useEffect(() => {
    layoutRef.current = layout;
  });
  // A layer of its own, so the prompt lies over the animals.
  return (
    <div className="absolute inset-0 isolate">
      <Clearing {...layout.clearing} />
      {children}
    </div>
  );
}
