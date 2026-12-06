import { defineConfig } from 'astro/config';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import sitemap from '@astrojs/sitemap';
import pagefind from 'astro-pagefind';

// Slugs of galleries flagged `"unlisted": true`. These are "link only":
// reachable by direct URL but kept out of the sitemap (and, elsewhere, the
// index pages, homepage band and search indexes). Read from the JSON manifests
// at config load so no slug has to be hard-coded here.
const galleriesDir = fileURLToPath(new URL('./src/content/galleries', import.meta.url));
const unlistedGallerySlugs = fs
  .readdirSync(galleriesDir)
  .filter((f) => f.endsWith('.json'))
  .filter((f) => {
    try {
      return JSON.parse(fs.readFileSync(path.join(galleriesDir, f), 'utf-8')).unlisted === true;
    } catch {
      return false;
    }
  })
  .map((f) => f.replace(/\.json$/, ''));

// Rehype plugin: turn a markdown image WITH a title — ![alt](src "Caption") —
// into <figure class="article-figure"><img><figcaption>Caption</figcaption></figure>,
// moving the title text into the figcaption. Images without a title are left
// as a plain <img>. Self-contained (no extra dependency).
function rehypeFigureFromTitle() {
  const isBlankText = (n) => n.type === 'text' && /^\s*$/.test(n.value);
  const makeFigure = (img) => {
    const title = img.properties.title;
    delete img.properties.title;
    return {
      type: 'element',
      tagName: 'figure',
      properties: { className: ['article-figure'] },
      children: [
        img,
        {
          type: 'element',
          tagName: 'figcaption',
          properties: {},
          children: [{ type: 'text', value: String(title) }],
        },
      ],
    };
  };
  const walk = (node) => {
    if (!node || !Array.isArray(node.children)) return;
    for (let i = 0; i < node.children.length; i++) {
      const child = node.children[i];
      // A standalone image is rendered as <p><img></p>; replace the whole <p>
      // so we never nest <figure> inside <p> (invalid HTML).
      if (child.type === 'element' && child.tagName === 'p') {
        const meaningful = child.children.filter((c) => !isBlankText(c));
        if (
          meaningful.length === 1 &&
          meaningful[0].tagName === 'img' &&
          meaningful[0].properties?.title
        ) {
          node.children[i] = makeFigure(meaningful[0]);
          continue;
        }
      }
      if (child.type === 'element' && child.tagName === 'img' && child.properties?.title) {
        node.children[i] = makeFigure(child);
        continue;
      }
      walk(child);
    }
  };
  return (tree) => walk(tree);
}

export default defineConfig({
  site: 'https://www.photoandmoto.fi',
  markdown: {
    rehypePlugins: [rehypeFigureFromTitle],
  },
  i18n: {
    defaultLocale: 'fi',
    locales: ['fi', 'en'],
    routing: {
      prefixDefaultLocale: true,
    },
  },
  image: {
    domains: ['photoandmoto.fi'],
    formats: ['webp', 'avif'],
    quality: 80,
  },
  integrations: [
    sitemap({
      i18n: {
        defaultLocale: 'fi',
        locales: {
          fi: 'fi-FI',
          en: 'en-US',
        },
      },
      filter: (page) =>
        !page.includes('/haku') &&
        !page.includes('/tilastot') &&
        !unlistedGallerySlugs.some((slug) => page.includes(`/${slug}`)),
    }),
    pagefind(),
  ],
});
