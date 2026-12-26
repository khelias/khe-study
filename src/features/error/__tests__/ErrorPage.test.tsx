import { render, screen } from '@testing-library/react';
import { expect, it, vi } from 'vitest';
import { ErrorBoundary } from '../../../engine/errorBoundary';
import { setLocale } from '../../../i18n';
import { ErrorPage } from '../ErrorPage';

const Broken = () => {
  throw new Error('broken');
};

it('stands in for what broke, with Lallipall sorry and a way back', () => {
  setLocale('et');
  const quiet = vi.spyOn(console, 'error').mockImplementation(() => undefined);
  render(
    <ErrorBoundary fallback={<ErrorPage />}>
      <Broken />
    </ErrorBoundary>,
  );
  expect(screen.getByRole('heading', { name: 'Midagi läks viltu' })).toBeInTheDocument();
  expect(screen.getByRole('button', { name: 'Ava leht uuesti' })).toBeInTheDocument();
  expect(document.querySelector<HTMLElement>('[data-frame]')?.dataset.frame).toBe('10');
  quiet.mockRestore();
});
