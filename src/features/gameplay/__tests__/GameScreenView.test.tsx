import { describe, expect, it, vi } from 'vitest';
import { render } from '@testing-library/react';
import { GameScreenView } from '../GameScreenView';

const view = (gameType: string) => {
  const noop = vi.fn();
  return render(
    <GameScreenView
      notifications={[]}
      onNotificationDismiss={noop}
      round={null}
      onReturnToMenu={noop}
      onMenuClick={noop}
      currentLevel={1}
      gameType={gameType}
      problem={null}
      soundEnabled={false}
      stars={0}
      spendStars={() => false}
      onTimeUp={noop}
      onAnswer={noop}
      paused={false}
      onTipReplay={noop}
      canReopenTip={false}
    />,
  );
};

describe('the play area', () => {
  const stageOf = (gameType: string) => view(gameType).container.querySelector('[data-stage]');

  it('is all the height under the bar for the star game', () => {
    const stage = stageOf('star_mapper');
    expect(stage).toHaveClass('flex-1');
    expect(stage).not.toHaveClass('under-bar');
  });

  it('goes under the bar for Kaalud, in the lit world', () => {
    const stage = stageOf('balance_scale');
    expect(stage).toHaveClass('under-bar', 'inset-0');
  });
});
