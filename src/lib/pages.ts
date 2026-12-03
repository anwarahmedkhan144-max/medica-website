// All pages of the site: src/site/pages/<slug>.json (settings) + <slug>.html (what goes inside <main>).
// The 29 condition pages and the hand-made pages all come through here and share src/layouts/Base.astro.
import type { PageMeta } from '../layouts/Base.astro';

const metas = import.meta.glob<PageMeta>('../site/pages/*.json', { eager: true, import: 'default' });
const bodies = import.meta.glob<string>('../site/pages/*.html', { eager: true, query: '?raw', import: 'default' });

export interface SitePage { slug: string; meta: PageMeta; body: string }

const slugOf = (p: string) => p.split('/').pop()!.replace(/\.(json|html)$/, '');

// The scroll hero ([data-msc-knee]) is switched to its pinned layout by knee-hero.js, which loads last (deferred). Until
// then the browser would paint the plain fallback (every step stacked as text). This tiny inline snippet, placed right
// after the hero, adds the same .msc-knee--js class at once, so the first paint already shows the finished first step.
// Reduced-motion visitors keep the stacked layout, exactly as knee-hero.js does.
const HERO_BOOT = '<script>(function(){var r=document.querySelector("[data-msc-knee]");' +
  'if(r&&!(window.matchMedia&&matchMedia("(prefers-reduced-motion: reduce)").matches))r.classList.add("msc-knee--js");})();</script>';
const bootHero = (html: string) => {
  const at = html.search(/<section[^>]*data-msc-knee/);
  if (at < 0) return html;
  const end = html.indexOf('</section>', at);
  if (end < 0) return html;
  const cut = end + '</section>'.length;
  return html.slice(0, cut) + '\n    ' + HERO_BOOT + html.slice(cut);
};

export const pages: SitePage[] = Object.entries(metas).map(([p, meta]) => {
  const slug = slugOf(p);
  const body = bodies[`../site/pages/${slug}.html`];
  if (body == null) throw new Error(`src/site/pages/${slug}.html is missing`);
  return { slug, meta, body: bootHero(body) };
});

export const getPage = (slug: string) => {
  const p = pages.find((x) => x.slug === slug);
  if (!p) throw new Error(`No page "${slug}" in src/site/pages`);
  return p;
};
