// All pages of the site: src/content/pages/<slug>.json (settings) + <slug>.html (what goes inside <main>).
// The 29 condition pages and the hand-made pages all come through here and share src/layouts/Base.astro.
import type { PageMeta } from '../layouts/Base.astro';

const metas = import.meta.glob<PageMeta>('../content/pages/*.json', { eager: true, import: 'default' });
const bodies = import.meta.glob<string>('../content/pages/*.html', { eager: true, query: '?raw', import: 'default' });

export interface SitePage { slug: string; meta: PageMeta; body: string }

const slugOf = (p: string) => p.split('/').pop()!.replace(/\.(json|html)$/, '');

export const pages: SitePage[] = Object.entries(metas).map(([p, meta]) => {
  const slug = slugOf(p);
  const body = bodies[`../content/pages/${slug}.html`];
  if (body == null) throw new Error(`src/content/pages/${slug}.html is missing`);
  return { slug, meta, body };
});

export const getPage = (slug: string) => {
  const p = pages.find((x) => x.slug === slug);
  if (!p) throw new Error(`No page "${slug}" in src/content/pages`);
  return p;
};
