import { describe, expect, it } from 'vitest';
import { render } from '@testing-library/react';
import { AchievementSticker, Sticker } from '../Sticker';
import { STICKER_PICTURES } from '../pictures';
import { hasPicture } from '../../pictures/sheet';
import { PATH_STICKER_IDS } from '../../../meta/stickers';

describe('Sticker', () => {
  it('has a picture for every sticker of the path set', () => {
    for (const id of PATH_STICKER_IDS) {
      expect(hasPicture(STICKER_PICTURES[id]), id).toBe(true);
      const { container, unmount } = render(<Sticker id={id} />);
      expect(container.firstElementChild, id).not.toHaveClass('border-dashed');
      unmount();
    }
  });

  it('shows an empty place for no sticker or an unknown one', () => {
    for (const id of [null, 'retired']) {
      const { container, unmount } = render(<Sticker id={id} />);
      expect(container.firstElementChild).toHaveClass('border-dashed');
      expect(container.firstElementChild?.childElementCount).toBe(0);
      unmount();
    }
  });

  it('is faint until its achievement is earned', () => {
    const { container, rerender } = render(<AchievementSticker icon="🏆" earned={false} />);
    expect(container.querySelector('.grayscale')).not.toBeNull();
    rerender(<AchievementSticker icon="🏆" />);
    expect(container.querySelector('.grayscale')).toBeNull();
  });
});
