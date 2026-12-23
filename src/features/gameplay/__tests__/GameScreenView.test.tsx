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
      onFailure={noop}
      onTimeUp={noop}
      onAnswer={noop}
      onMove={undefined}
      paused={false}
      onTipReplay={noop}
      canReopenTip={false}
    />,
  );
};

describe('the play area', () => {
  const stageOf = (gameType: string) => view(gameType).container.querySelector('[data-stage]');

  it('is a column under the bar for a boxed game', () => {
    expect(stageOf('compare_sizes')).toHaveAttribute('data-stage', 'boxed');
  });

  it('is all the height under the bar for an immersive game', () => {
    const stage = stageOf('star_mapper');
    expect(stage).toHaveAttribute('data-stage', 'immersive');
    expect(stage).toHaveClass('flex-1');
    expect(stage).not.toHaveClass('under-bar');
  });

  it('goes under the bar for Kaalud, in the lit world', () => {
    const stage = stageOf('balance_scale');
    expect(stage).toHaveAttribute('data-stage', 'immersive');
    expect(stage).toHaveClass('under-bar', 'inset-0');
  });
});
