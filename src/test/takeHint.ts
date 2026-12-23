import { fireEvent, screen } from '@testing-library/react';

/** Takes a paid hint as a child does: its button says what it does, and the star goes in the offer. */
export function takeHint(id: string): void {
  fireEvent.click(screen.getByTestId(`paid-hint-${id}`));
  fireEvent.click(screen.getByTestId('hint-take'));
}
