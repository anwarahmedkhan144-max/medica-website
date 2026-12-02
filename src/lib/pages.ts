// All pages of the site: src/site/pages/<slug>.json (settings) + <slug>.html (what goes inside <main>).
// The 29 condition pages and the hand-made pages all come through here and share src/layouts/Base.astro.
import type { PageMeta } from '../layouts/Base.astro';

const metas = import.meta.glob<PageMeta>('../site/pages/*.json', { eager: true, import: 'default' });
const bodies = import.meta.glob<string>('../site/pages/*.html', { eager: true, query: '?raw', import: 'default' });

export interface SitePage { slug: string; meta: PageMeta; body: string }

const slugOf = (p: string) => p.split('/').pop()!.replace(/\.(json|html)$/, '');

export const pages: SitePage[] = Object.entries(metas).map(([p, meta]) => {
  const slug = slugOf(p);
  const body = bodies[`../site/pages/${slug}.html`];
  if (body == null) throw new Error(`src/site/pages/${slug}.html is missing`);
  return { slug, meta, body };
});

export const getPage = (slug: string) => {
  const p = pages.find((x) => x.slug === slug);
  if (!p) throw new Error(`No page "${slug}" in src/site/pages`);
  return p;
};
