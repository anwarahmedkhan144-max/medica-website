// Builds one page per article (src/site/pages/<slug>.html + .json) from the converted live posts.
// Usage: node .claude/build-articles.cjs <content.json>
//   <content.json>: made by .claude/fetch-articles.cjs (posts from https://medicastemcells.com/articles/ via the WordPress API, cleaned)
// List data (dates, topics, featured images, reading time) comes from public/assets/js/articles-data.js.
// Styles/behaviour: assets/css/article-motion.css, assets/js/article-motion.js (prefix at-).
const fs = require('fs'), path = require('path');
const ROOT = path.resolve(__dirname, '..');
const content = JSON.parse(fs.readFileSync(process.argv[2], 'utf8'));
const win = {}; new Function('window', fs.readFileSync(ROOT + '/public/assets/js/articles-data.js', 'utf8'))(win);
const BLOG = win.MEDICA_BLOG, TOPICS = {}; win.MEDICA_BLOG_TOPICS.forEach(t => TOPICS[t.key] = t.name);
const base = JSON.parse(fs.readFileSync(ROOT + '/src/site/pages/articles.json', 'utf8'));
const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const fmt = d => new Date(d).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' });
const ARROW = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg>';
const BACK = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M19 12H5M11 6l-6 6 6 6"/></svg>';
const ICON = {
  cal: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="5" width="18" height="16" rx="3"/><path d="M16 3v4M8 3v4M3 11h18"/></svg>',
  clock: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>',
  pen: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 20h4L19 9l-4-4L4 16z"/><path d="M13 7l4 4"/></svg>',
  book: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 5a2 2 0 012-2h13v16H6a2 2 0 00-2 2z"/><path d="M4 19V5M8 7h7"/></svg>',
  link: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M10 14a4 4 0 005.7 0l3-3a4 4 0 00-5.7-5.7l-1 1"/><path d="M14 10a4 4 0 00-5.7 0l-3 3a4 4 0 005.7 5.7l1-1"/></svg>',
  linkedin: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="4"/><path d="M8 11v6M8 7.5v.01M12 17v-6M12 13.5a2.5 2.5 0 015 0V17"/></svg>',
  facebook: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M14 8h3V4h-3a4 4 0 00-4 4v3H7v4h3v6h4v-6h3l1-4h-4V8z"/></svg>',
  x: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 4l16 16M20 4L4 20"/></svg>',
  whatsapp: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 20l1.3-4A8 8 0 1112 20a8 8 0 01-4-1z"/><path d="M9 9.5c0 3 2.5 5.5 5.5 5.5l1-1.5-2-1-1 1c-1-.5-2-1.5-2.5-2.5l1-1-1-2z"/></svg>',
  email: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="3"/><path d="M4 7l8 6 8-6"/></svg>'
};
const share = '<div class="at-share"><span>Share</span>' +
  '<button type="button" data-at-copy aria-label="Copy link">' + ICON.link + '</button>' +
  ['linkedin', 'facebook', 'x', 'whatsapp', 'email'].map(k => '<a data-at-share="' + k + '" href="#" target="_blank" rel="noopener" aria-label="Share on ' + { linkedin: 'LinkedIn', facebook: 'Facebook', x: 'X', whatsapp: 'WhatsApp', email: 'email' }[k] + '">' + ICON[k] + '</a>').join('') + '</div>';

let made = 0;
for (const c of content) {
  const i = BLOG.findIndex(b => b.s === c.slug); if (i < 0) { console.warn('not in list', c.slug); continue; }
  const a = BLOG[i], topic = TOPICS[a.k] || 'Articles';
  const lead = c.desc || a.x;
  const pub = fmt(a.d), upd = (new Date(c.modified) - new Date(a.d)) / 864e5 > 30 ? fmt(c.modified) : '';
  const hasToc = c.toc.length >= 2;
  const toc = c.toc.concat(c.faq.length ? [['faq', 'Frequently asked questions']] : []);
  const faq = c.faq.length ? '<section class="at-faq" aria-labelledby="faq"><h2 id="faq">Frequently asked questions</h2>' + c.faq.map((f, k) =>
    '<div class="at-q' + (k ? '' : ' is-open') + '"><h3><button type="button" aria-expanded="' + (k ? 'false' : 'true') + '" aria-controls="at-q' + k + '" id="at-qb' + k + '"><span>' + esc(f[0]) + '</span><i aria-hidden="true"></i></button></h3>' +
    '<div class="at-q__a" id="at-q' + k + '" role="region" aria-labelledby="at-qb' + k + '"><div>' + f[1] + '</div></div></div>').join('') + '</section>' : '';
  const newer = BLOG[i - 1], older = BLOG[i + 1];
  const same = BLOG.filter(b => b.k === a.k && b.s !== a.s), rel = [];
  // nearest in time on the same topic, then fill from the whole list
  same.sort((x, y) => Math.abs(new Date(x.d) - new Date(a.d)) - Math.abs(new Date(y.d) - new Date(a.d)));
  for (const b of same.concat(BLOG.filter(b => b.k !== a.k && b.s !== a.s))) { if (rel.length === 3) break; if (b !== newer && b !== older) rel.push(b); }
  const pn = (b, dir) => b ? '<a href="' + b.s + '.html" data-dir="' + dir + '"><img src="' + b.i + '" alt="" loading="lazy" decoding="async"><small>' + (dir === 'prev' ? BACK + 'Newer article' : 'Older article' + ARROW) + '</small><b>' + esc(b.t) + '</b></a>' : '<span></span>';

  const html = `    <div class="at-progress" aria-hidden="true"><b data-at-progress></b></div>

    <!-- HERO: title, topic, meta + the framed featured image -->
    <section class="page-hero on-dark at-hero">
      <div class="at-hero__fx" aria-hidden="true"><canvas data-cells></canvas><i></i><i></i></div>
      <div class="container at-hero__grid">
        <div>
          <nav class="crumbs fade-in" style="--d:.1s" aria-label="Breadcrumb"><a href="index.html">Home</a><span>/</span><a href="resources.html">Resources</a><span>/</span><a href="articles.html">Articles</a></nav>
          <a class="at-topic fade-in" style="--d:.2s" href="articles.html?topic=${a.k}"><i aria-hidden="true"></i>${esc(topic)}</a>
          <h1 class="h1 at-title fade-in" style="--d:.3s">${esc(a.t)}</h1>
          <p class="lead fade-in" style="--d:.45s">${esc(lead)}</p>
          <ul class="at-meta fade-in" style="--d:.6s">
            <li>${ICON.cal}<span>Published <b>${pub}</b></span></li>
            ${upd ? `<li>${ICON.pen}<span>Updated <b>${upd}</b></span></li>` : ''}
            <li>${ICON.clock}<span><b>${a.m} min</b> read</span></li>
          </ul>
        </div>
        <div class="at-visual fade-in" style="--d:.35s">
          <div class="at-frame"><img src="${a.i}" alt="${esc(a.alt || '')}" fetchpriority="high" decoding="async"></div>
          <div class="at-badge" aria-hidden="true"><span>${ICON.book}</span><div><b>${a.m} min</b><small>${esc(topic)}</small></div></div>
        </div>
      </div>
    </section>

    <!-- BODY: contents + share on the left, the article on the right -->
    <section class="section at-body-sec">
      <div class="container at-layout${hasToc ? '' : ' at-layout--notoc'}">
        <aside class="at-aside">
          ${hasToc ? `<nav class="at-toc" aria-label="On this page">
            <div class="at-toc__head">
              <span class="at-ring" aria-hidden="true"><svg viewBox="0 0 44 44"><defs><linearGradient id="at-ring-g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#7fd3f7"/><stop offset="1" stop-color="#008ecf"/></linearGradient></defs><circle class="at-ring__bg" cx="22" cy="22" r="19"/><circle class="at-ring__fg" cx="22" cy="22" r="19" pathLength="100" data-at-ring/></svg><b data-at-pct>0%</b></span>
              <p class="at-toc__title"><b>On this page</b><span class="at-toc__left" data-at-left>${a.m} min left</span></p>
            </div>
            <ol><span class="at-toc__bar" aria-hidden="true"></span>${toc.map((t, k) => `<li><a href="#${t[0]}"><span>${String(k + 1).padStart(2, '0')}</span>${esc(t[1])}</a></li>`).join('')}</ol>
            <button type="button" class="at-toc__top" data-at-top><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 19V5M6 11l6-6 6 6"/></svg>Back to top</button>
          </nav>` : ''}
          ${share}
        </aside>
        <article class="at-article" data-at-article data-min="${a.m}" data-url="https://medicastemcells.com/${a.s}/">
${c.html}
${faq}
          <div class="at-cta">
            <div><small>Next step</small><h2>Is regenerative treatment right for you?</h2><p>Tell us about your joint and our clinical team will give you an honest answer. No GP referral needed.</p></div>
            <div class="at-cta__btns"><a class="at-btn at-btn--blue" href="am-i-candidate.html">Am I a candidate?${ARROW}</a><a class="at-btn at-btn--line" href="book-appointment.html">Book a consultation</a></div>
          </div>
        </article>
      </div>
    </section>

    <!-- MORE: newer / older, then three related articles -->
    <section class="section at-more-sec">
      <div class="container">
        <div class="at-pn reveal">${pn(newer, 'prev')}${pn(older, 'next')}</div>
        <div class="at-more-head reveal"><div><span class="eyebrow">Keep reading</span><h2 class="h2">More on <em>${esc(topic.toLowerCase())}.</em></h2></div><a class="at-all" href="articles.html">All articles${ARROW}</a></div>
        <div class="at-rel reveal">${rel.map(b => `<a href="${b.s}.html"><span class="at-rel__img"><img src="${b.i}" alt="" loading="lazy" decoding="async"></span><span class="at-rel__body"><small>${fmt(b.d)} · ${b.m} min read</small><b>${esc(b.t)}</b><span class="at-rel__go">Read article${ARROW}</span></span></a>`).join('')}</div>
      </div>
    </section>
`;
  const json = Object.assign({}, base, {
    title: a.t + ' | Medica Stem Cells',
    description: lead.length > 160 ? lead.slice(0, 157).replace(/\s+\S*$/, '') + '…' : lead,
    page: a.s, bodyClass: 'at-page',
    css: base.css.filter(x => !/articles-motion/.test(x)).concat('assets/css/article-motion.css'),
    scripts: base.scripts.filter(x => !/articles-(data|motion)/.test(x.src)).concat({ src: 'assets/js/article-motion.js', defer: true })
  });
  fs.writeFileSync(ROOT + '/src/site/pages/' + a.s + '.html', html);
  fs.writeFileSync(ROOT + '/src/site/pages/' + a.s + '.json', JSON.stringify(json, null, 2) + '\n');
  made++;
}
console.log('article pages written:', made);
