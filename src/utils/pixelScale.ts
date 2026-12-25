/** What a live picture is drawn with at most, for a large tablet's sake. */
const MOST_PIXELS = 3_200_000;

/** Drawn pixels to a pixel of the page. */
export const pixelScale = (width: number, height: number): number =>
  Math.min(2, window.devicePixelRatio || 1, Math.sqrt(MOST_PIXELS / Math.max(1, width * height)));
