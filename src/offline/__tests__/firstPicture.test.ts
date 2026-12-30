import { afterEach, describe, expect, it, vi } from 'vitest';
import { CAMP_KEEP, FIRST_STAND, fitScene, SCENE } from '../../components/scenes/fit';
import { showFirstPicture } from '../firstPicturePlugin';

const show = (width: number, height: number) => {
  document.head.innerHTML = '<link id="first-picture" href="/assets/summer.webp">';
  document.body.innerHTML = '<div id="root"></div>';
  vi.stubGlobal('innerWidth', width);
  vi.stubGlobal('innerHeight', height);
  showFirstPicture();
  return document.querySelector<HTMLImageElement>('#root img');
};

describe('the first picture', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    document.head.innerHTML = document.body.innerHTML = '';
  });

  it.each([
    [320, 568],
    [390, 844],
    [1180, 820],
    [1440, 900],
    [1920, 600],
  ])('stands where the first screen draws the camp at %ix%i', (width, height) => {
    const { middle } = FIRST_STAND[width / height >= 6 / 5 ? 'wide' : 'upright'];
    const keep = { ...CAMP_KEEP, below: 0, beside: 0, middle };
    const { scale, left, top } = fitScene({ width, height }, keep);
    const { style } = show(width, height)!;
    expect(parseFloat(style.width)).toBeCloseTo(SCENE.width * scale, 3);
    expect(parseFloat(style.height)).toBeCloseTo(SCENE.height * scale, 3);
    expect(parseFloat(style.top)).toBeCloseTo(top, 3);
    expect(parseFloat(style.left)).toBeCloseTo(left + ((SCENE.phone - SCENE.width) / 2) * scale, 3);
  });

  it('is only fetched on a low screen, and not shown to one who has been here', () => {
    expect(show(844, 390)).toBeNull();
    document.head.innerHTML = '';
    showFirstPicture();
    expect(document.querySelector('#root img')).toBeNull();
  });
});
