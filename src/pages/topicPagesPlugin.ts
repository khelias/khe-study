import type { Plugin } from 'vite';
import { siteOrigins } from '../site';
import { topicPages } from './topicPages';

/** Writes the pages for a parent into the build at the root of the app's own address. */
export function topicPagesPlugin(): Plugin {
  let origins = { origin: '', oldOrigin: '' };
  return {
    name: 'lallipall-topic-pages',
    apply: (config, { command }) => command === 'build' && (config.base ?? '/') === '/',
    configResolved(config) {
      origins = siteOrigins(config.env);
    },
    generateBundle(_, bundle) {
      const files = Object.values(bundle);
      const css = files.flatMap((one) =>
        one.type === 'chunk' && one.isEntry
          ? [...(one.viteMetadata?.importedCss ?? [])].map((name) => `/${name}`)
          : [],
      );
      if (css.length === 0) this.error('topic pages: the app has no stylesheet');
      const file = (source: string): string => {
        const built = files.find(
          (one) => one.type === 'asset' && one.originalFileNames.includes(source),
        );
        return built ? `/${built.fileName}` : this.error(`topic pages: ${source} is not built`);
      };
      for (const [fileName, source] of Object.entries(topicPages({ ...origins, css, file }))) {
        this.emitFile({ type: 'asset', fileName, source });
      }
    },
  };
}
