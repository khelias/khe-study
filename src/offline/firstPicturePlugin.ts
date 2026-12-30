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
  link.rel = 'preload';
  link.as = 'image';
  link.href = home + file;
  document.head.append(link);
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
        ];
      },
    },
  };
}
