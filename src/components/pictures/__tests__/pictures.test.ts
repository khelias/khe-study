import { describe, expect, it } from 'vitest';
import { VOCABULARY_PACKS } from './packEmoji';
import { ACHIEVEMENTS } from '../../../engine/achievements';
import { PATH_STICKER_IDS } from '../../../meta/stickers';
import { STICKER_PICTURES } from '../../stickers/pictures';
import { hasPicture, pictureStyle, splitPictures } from '../sheet';

describe('the picture sheet', () => {
  it.each(Object.entries(VOCABULARY_PACKS))(
    'has a picture for every emoji of %s',
    (_file, emoji) => {
      expect(emoji.length).toBeGreaterThan(0);
      expect(emoji.filter((one) => !hasPicture(one))).toEqual([]);
    },
  );

  it('has one for every badge and sticker', () => {
    const badges = Object.values(ACHIEVEMENTS).map((achievement) => achievement.icon);
    const stickers = PATH_STICKER_IDS.map((id) => STICKER_PICTURES[id]);
    expect([...badges, ...stickers].filter((one) => !hasPicture(one))).toEqual([]);
  });

  it('finds the same picture with and without a variation selector', () => {
    expect(pictureStyle('☀️')).toEqual(pictureStyle('☀'));
    expect(pictureStyle('no such')).toBeNull();
  });

  it('cuts a text into pictures and words, keeping a joined emoji whole', () => {
    expect(splitPictures('🚢 🚢')).toEqual([
      { text: '🚢', picture: true },
      { text: ' ', picture: false },
      { text: '🚢', picture: true },
    ]);
    expect(splitPictures('🧑‍🏫 7')).toEqual([
      { text: '🧑‍🏫', picture: true },
      { text: ' 7', picture: false },
    ]);
  });
});
