import { fireEvent, screen } from '@testing-library/react';

/** Takes a paid hint as a child does: the lamp shows what there is, and the star goes there. */
export function takeHint(id: string): void {
  fireEvent.click(screen.getByTestId('hint-lamp'));
  fireEvent.click(screen.getByTestId(`hint-take-${id}`));
}

/** The hints the lamp has now; none while it is out. */
export function hintsOffered(): string[] {
  const lamp = screen.queryByTestId<HTMLButtonElement>('hint-lamp');
  if (!lamp || lamp.disabled) return [];
  fireEvent.click(lamp);
  const ids = screen
    .getAllByTestId(/^hint-take-/)
    .map((hint) => hint.dataset.testid!.replace('hint-take-', ''));
  fireEvent.keyDown(window, { key: 'Escape' });
  return ids;
}
