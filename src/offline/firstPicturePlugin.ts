import type { Plugin } from 'vite';
import { APP_KEY } from '../games/appKey';

/** The camp of a child who is here for the first time. */
const FIRST_PICTURE = 'src/components/camp/art/summer.webp';

/** Runs in the page's head: the picture sets out with the app and not after it. A child who has been here has it saved. */
function fetchFirstPicture(file: string, home: string, key: string): void {
  try {
    if (location.pathname !== home || localStorage.getItem(key)) return;
  } catch {
    // Nothing can be saved here, so every time is the first.
  }
  const link = document.createElement('link');
  link.id = 'first-picture';
  link.rel = 'preload';
  link.as = 'image';
  link.href = home + file;
  document.head.append(link);
}

/**
 * Runs after `#root`: the camp stands where the first screen (`FirstStart`) will draw it, so that a child
 * on a slow line looks at it and not at an empty page. React puts its own over it. By itself, since its
 * text goes into the page: the sums are those of `fitScene` for a scene with nothing over it, but for a
 * low screen on its side.
 */
export function showFirstPicture(): void {
  const link = document.querySelector<HTMLLinkElement>('#first-picture');
  const [width, height] = [window.innerWidth, window.innerHeight];
  if (!link || (height < 521 && width > height)) return;
  const scale = Math.max(width / 1860, height / 844);
  // The place of the camp in the middle of the screen: `FIRST_STAND`.
  const middle = width >= height * 1.2 ? 360 : 195;
  const left = Math.max(width / 2 - middle * scale, width - 1125 * scale) - 735 * scale;
  const image = document.createElement('img');
  image.src = link.href;
  image.alt = '';
  image.style.cssText =
    `position:absolute;max-width:none;left:${left.toFixed(3)}px;` +
    `top:${Math.min(0, height - 638 * scale)}px;width:${1860 * scale}px;height:${844 * scale}px`;
  const screen = document.createElement('div');
  screen.style.cssText = 'position:relative;height:100dvh;overflow:clip';
  screen.append(image);
  document.getElementById('root')!.append(screen);
}

export function firstPicturePlugin(): Plugin {
  let base = '/';
  return {
    name: 'lallipall-first-picture',
    apply: 'build',
    configResolved(config) {
      base = config.base;
    },
    transformIndexHtml: {
      order: 'post',
      handler(_, { bundle = {} }) {
        const picture = Object.values(bundle).find(
          (one) => one.type === 'asset' && one.originalFileNames.includes(FIRST_PICTURE),
        );
        if (!picture) throw new Error(`${FIRST_PICTURE} is not in the build`);
        // Without the base, so the worker does not count it among the files a new page must have (`sw.ts`).
        const args = [picture.fileName, base, APP_KEY].map((arg) => JSON.stringify(arg));
        return [
          {
            tag: 'script',
            children: `(${fetchFirstPicture.toString()})(${args.join(', ')})`,
            injectTo: 'head-prepend',
          },
          { tag: 'script', children: `(${showFirstPicture.toString()})()`, injectTo: 'body' },
        ];
      },
    },
  };
}
