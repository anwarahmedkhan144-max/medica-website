// Turn the 83 live WordPress/Elementor posts into clean article HTML (+ FAQ + TOC), save inline images as WebP.
// Usage: download the posts first (WordPress API, category 69, 2 pages of 50) into p1.json / p2.json, run this in that folder, then
//   node .claude/build-articles.cjs out.json
// Output: out.json  [{slug,title,date,modified,desc,html,faq:[[q,a]],toc:[[id,text]]}]
const fs = require('fs'), path = require('path');
const ROOT = require('path').resolve(__dirname, '..');
const sharp = require(ROOT + '/node_modules/sharp');
const posts = [...require('./p1.json'), ...require('./p2.json')];
const SLUGS = new Set(posts.map(p => p.slug));
const PAGES = new Set(fs.readdirSync(ROOT + '/src/site/pages').filter(f => f.endsWith('.html')).map(f => f.slice(0, -5)));
const LIVE2LOCAL = { '': 'index.html', 'book-appointment': 'book-appointment.html', 'our-approach': 'approach.html', 'doctors': 'doctors.html', 'testimonials': 'results.html',
  'contact-us': 'clinics.html', 'faq': 'faq.html', 'faqs': 'faq.html', 'publications': 'publications.html', 'articles': 'articles.html', 'candidate-form': 'am-i-candidate.html',
  'regenerative-therapy-non-surgical': 'treatments.html', 'written-testimonials': 'patient-stories.html', 'video-testimonials': 'video-testimonials.html',
  'knee-pain-treatment': 'knee-surgery-alternative.html', 'resources': 'resources.html' };

const ent = s => s.replace(/&nbsp;/g, ' ');
const text = s => ent(s.replace(/<[^>]+>/g, ' ')).replace(/\s+/g, ' ').trim();
const ALLOW = { p: 1, h2: 1, h3: 1, h4: 1, ul: 1, ol: 1, li: 1, strong: 1, b: 1, em: 1, i: 1, a: 1, br: 1, table: 1, thead: 1, tbody: 1, tr: 1, th: 1, td: 1, blockquote: 1, img: 1, sup: 1, sub: 1 };
const mapHref = (h) => {
  h = h.replace(/&amp;/g, '&');
  const m = /^https?:\/\/(?:www\.)?medicastemcells\.com\/?([^?#]*?)\/?(#.*)?$/.exec(h);
  if (!m) return { href: h, ext: /^https?:/.test(h) };
  const s = m[1].replace(/\/$/, ''), hash = m[2] || '';
  if (SLUGS.has(s) || PAGES.has(s)) return { href: s + '.html' + hash };
  if (LIVE2LOCAL[s] !== undefined) return { href: LIVE2LOCAL[s] + hash };
  return { href: h, ext: true };
};
let imgJobs = [];
const clean = (html, slug) => {
  html = html.replace(/<style[\s\S]*?<\/style>/gi, '').replace(/<svg[\s\S]*?<\/svg>/gi, '').replace(/<script[\s\S]*?<\/script>/gi, '').replace(/<!--[\s\S]*?-->/g, '');
  html = html.replace(/<(\/?)([a-zA-Z0-9]+)([^>]*)>/g, (all, close, tag, attrs) => {
    tag = tag.toLowerCase();
    if (!ALLOW[tag]) return tag === 'div' && !close ? ' ' : (tag === 'span' ? '' : ' ');
    if (close) return '</' + (tag === 'b' ? 'strong' : tag === 'i' ? 'em' : tag) + '>';
    if (tag === 'b') return '<strong>'; if (tag === 'i') return '<em>';
    if (tag === 'a') {
      const h = /href\s*=\s*"([^"]*)"/i.exec(attrs); if (!h) return '<a>';
      const r = mapHref(h[1]);
      return '<a href="' + r.href.replace(/"/g, '&quot;') + '"' + (r.ext ? ' target="_blank" rel="noopener"' : '') + '>';
    }
    if (tag === 'img') {
      const s = /src\s*=\s*"([^"]+)"/i.exec(attrs); if (!s) return '';
      const alt = (/alt\s*=\s*"([^"]*)"/i.exec(attrs) || [, ''])[1];
      const n = imgJobs.filter(j => j.slug === slug).length + 1, file = 'assets/img/blog/inline/' + slug + '-' + n + '.webp';
      imgJobs.push({ slug, src: s[1], file });
      return '<figure class="at-fig"><img src="' + file + '" alt="' + alt + '" loading="lazy" decoding="async"></figure>';
    }
    if (tag === 'td' || tag === 'th') { const cs = /colspan="(\d+)"/.exec(attrs); return '<' + tag + (cs && cs[1] !== '1' ? ' colspan="' + cs[1] + '"' : '') + '>'; }
    return '<' + tag + '>';
  });
  // tidy: empty tags, whitespace, figures inside p
  for (let k = 0; k < 3; k++) html = html.replace(/<(p|li|strong|em|a|h2|h3|h4)>\s*<\/\1>/g, '');
  html = html.replace(/<p>\s*(<figure[\s\S]*?<\/figure>)\s*<\/p>/g, '$1');
  return ent(html).replace(/\s+/g, ' ').replace(/>\s+</g, '><').replace(/<\/(p|ul|ol|table|blockquote|figure|h2|h3|h4)>/g, '</$1>\n').trim();
};
const segs = (c) => { const re = /data-widget_type="([^"]+)"/g; let m, out = [], last = null; while ((m = re.exec(c))) { if (last) out.push([last[0], c.slice(last[1], m.index)]); last = [m[1], m.index]; } if (last) out.push([last[0], c.slice(last[1])]); return out.map(x => [x[0], x[1].replace(/<[^>]*$/, '')]); };
const slugify = s => s.toLowerCase().replace(/&[a-z]+;|&#\d+;/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 60);
const decode = s => s.replace(/&#8217;/g, '’').replace(/&#8216;/g, '‘').replace(/&#8220;/g, '“').replace(/&#8221;/g, '”').replace(/&#8211;/g, '–').replace(/&#8212;/g, '—').replace(/&#038;|&amp;/g, '&').replace(/&#8230;/g, '…').replace(/&nbsp;/g, ' ');

const out = []; let dupes = 0;
for (const p of posts) {
  const title = decode(p.title.rendered), c = p.content.rendered;
  const blocks = []; let faq = [], cards = null;
  const flushCards = () => { if (cards) { blocks.push({ t: 'cards', items: cards }); cards = null; } };
  for (const [type, raw] of segs(c)) {
    const h = raw.replace(/^[^>]*>/, '');
    const t = type.split('.')[0];
    if (t === 'heading') {
      const ht = decode(text(h.split(/<\/h\d>/)[0] || h));
      if (/^share:?$/i.test(ht) || /^send us a message$/i.test(ht) || /^recent articles$/i.test(ht)) break;
      if (!ht || ht.replace(/\W/g, '').toLowerCase() === title.replace(/\W/g, '').toLowerCase()) continue;
      const lv = +((/<h(\d)/.exec(h) || [, 2])[1]);
      flushCards(); blocks.push({ t: 'h', lv, text: ht }); continue;
    }
    if (t === 'wpr-sharing-buttons' || t === 'form' || t === 'wpr-grid') break;
    if (t === 'text-editor') { flushCards(); const html = clean(h.split(/<div class="elementor-element /)[0], p.slug); if (text(html)) blocks.push({ t: 'html', html }); continue; }
    if (t === 'icon-list') { flushCards(); const items = [...h.matchAll(/elementor-icon-list-text">([\s\S]*?)<\/span>/g)].map(m => clean(m[1], p.slug)).filter(x => text(x)); if (items.length) blocks.push({ t: 'list', items }); continue; }
    if (t === 'wpr-advanced-accordion') {
      flushCards();
      const body = h.replace(/<svg[\s\S]*?<\/svg>/g, '');
      const qs = [...body.matchAll(/wpr-acc-title-text">([\s\S]*?)<\/h\d>[\s\S]*?wpr-acc-panel-content">([\s\S]*?)<\/div>\s*<\/div>/g)].map(m => [decode(text(m[1])), clean(m[2], p.slug)]);
      faq = faq.concat(qs); blocks.push({ t: 'faq' }); continue;
    }
    if (t === 'thegem-styled-textbox') {
      const tt = (/gem-textbox-title[^>]*>([\s\S]*?)<\/div>/.exec(h) || [, ''])[1];
      const desc = (/gem-textbox-description[^>]*>([\s\S]*?)<\/div>/.exec(h) || [, ''])[1];
      if (text(tt) || text(desc)) { (cards = cards || []).push([decode(text(tt)), desc ? clean(desc, p.slug) : '']); }
      continue;
    }
    if (t === 'wpr-data-table') { flushCards(); const tb = /<table[\s\S]*?<\/table>/.exec(h); if (tb) blocks.push({ t: 'html', html: '<div class="at-table">' + clean(tb[0], p.slug) + '</div>' }); continue; }
    if (t === 'thegem-quoted-text') { flushCards(); const q = /<blockquote[\s\S]*?<\/blockquote>/.exec(h); if (q) blocks.push({ t: 'html', html: clean(q[0], p.slug).replace(/<\/?h\d>/g, m => m[1] === '/' ? '</strong></p>' : '<p><strong>') }); continue; }
    if (t === 'image') { flushCards(); const im = /<img[^>]+>/.exec(h); if (im) blocks.push({ t: 'html', html: clean(im[0], p.slug) }); continue; }
    // title, featured image, template, divider, button: skipped
  }
  flushCards();
  // heading levels: the smallest level used becomes h2, deeper ones h3
  const lvs = blocks.filter(b => b.t === 'h').map(b => b.lv), min = Math.min(...lvs, 2);
  const toc = [], used = {};
  let html = '';
  let faqDone = false;
  // drop a heading that only introduces the FAQ (we render our own FAQ section with its own heading)
  for (let i = 0; i < blocks.length; i++) {
    const b = blocks[i];
    if (b.t === 'h') {
      if (blocks[i + 1] && blocks[i + 1].t === 'faq') continue;
      const L = Math.min(4, Math.max(2, b.lv)); html += '<h' + L + '>' + b.text + '</h' + L + '>\n';
    } else if (b.t === 'html') html += b.html + '\n';
    else if (b.t === 'list') html += '<ul class="at-ticks">' + b.items.map(x => '<li>' + x.replace(/^<p>|<\/p>\s*$/g, '') + '</li>').join('') + '</ul>\n';
    else if (b.t === 'cards') html += '<div class="at-cards">' + b.items.map(x => '<div class="at-card"><i aria-hidden="true"></i><b>' + x[0] + '</b>' + (x[1] ? '<div>' + x[1] + '</div>' : '') + '</div>').join('') + '</div>\n';
    else if (b.t === 'faq' && !faqDone) { faqDone = true; }
  }
  // one pass over every heading (widgets and those written inside text blocks): smallest level -> h2 (listed in the contents), deeper -> h3
  const levels = [...html.matchAll(/<h([234])>([\s\S]*?)<\/h\1>/g)].filter(m => text(m[2]).length <= 160).map(m => +m[1]), top = Math.min(...levels, 4);
  html = html.replace(/<h([234])>([\s\S]*?)<\/h\1>/g, (all, l, inner) => {
    const tx = decode(text(inner)); if (!tx) return '';
    if (tx.length > 160) return '<p>' + inner + '</p>';
    if (+l > top) return '<h3>' + inner + '</h3>';
    let id = slugify(tx) || 'section'; while (used[id]) id += '-2'; used[id] = 1; toc.push([id, tx.replace(/:$/, '')]);
    return '<h2 id="' + id + '">' + inner + '</h2>';
  });
  // some old posts repeat a paragraph back-to-back (or inside one <p>): keep one copy
  let lastP = '';
  html = html.replace(/<p>([\s\S]*?)<\/p>\n?/g, (all, inner) => {
    let t = inner.trim();
    const half = Math.floor(t.length / 2), a1 = t.slice(0, half).trim(), a2 = t.slice(half).trim();
    if (t.length > 120 && a1 === a2) { t = a1; dupes++; }
    const rep = /^([\s\S]{120,}?)\s+\1/.exec(t); if (rep) { t = rep[1] + t.slice(rep[0].length); dupes++; }
    const key = text(t);
    if (key && key === lastP) { dupes++; return ''; }
    lastP = key; return '<p>' + t + '</p>\n';
  });
  // the medical disclaimer paragraph: mark it so it can be styled apart
  html = html.replace(/<p>(<em>)?(This article is for (general )?informational purposes[\s\S]*?)<\/p>/i, '<p class="at-disclaimer">$1$2</p>');
  out.push({ slug: p.slug, title, date: p.date, modified: p.modified, desc: decode((p.yoast_head_json && p.yoast_head_json.description) || ''), html, faq, toc });
}
fs.writeFileSync('out.json', JSON.stringify(out, null, 1));
console.log('repeated paragraphs removed', dupes); console.log('posts', out.length, 'no-html', out.filter(o => o.html.length < 500).map(o => o.slug), 'faq', out.filter(o => o.faq.length).length, 'images', imgJobs.length);

(async () => {
  fs.mkdirSync(ROOT + '/public/assets/img/blog/inline', { recursive: true });
  let ok = 0, bad = [];
  for (const j of imgJobs) {
    const dest = ROOT + '/public/' + j.file;
    if (fs.existsSync(dest)) { ok++; continue; }
    try {
      const r = await fetch(j.src.replace(/&amp;/g, '&')); if (!r.ok) throw new Error(r.status);
      const buf = Buffer.from(await r.arrayBuffer());
      await sharp(buf).resize({ width: 1400, withoutEnlargement: true }).webp({ quality: 80 }).toFile(dest); ok++;
    } catch (e) { bad.push(j.src + ' ' + e.message); }
  }
  console.log('images saved', ok, 'failed', bad.length, bad.slice(0, 5));
})();
