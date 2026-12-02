// Imports the static Medica site (Desktop\Medicawebsite) into this Astro project.
//   node scripts/import-static.mjs [path-to-static-site]
// For every page it writes
//   src/content/pages/<slug>.json  — title, description, canonical, body class, stylesheets, scripts (in their original order)
//   src/content/pages/<slug>.html  — what is inside <main>, untouched
// and once: src/content/shell.json (favicon links + the #files-missing notice that start every page),
// and copies assets/ + favicon.ico into public/. The shared head / header / footer / scripts live in src/layouts/Base.astro.
// Safe to run again: it overwrites only what it writes. The 29 generated condition pages can still be rebuilt with the
// PowerShell builder in the static site and then re-imported with this script.
import fs from 'node:fs';
import path from 'node:path';

const SITE = process.argv[2] || 'C:/Users/HI/Desktop/Medicawebsite';
const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1')), '..');
const OUT = path.join(ROOT, 'src/content/pages');
const SKIP = /backup|page-template/;
fs.mkdirSync(OUT, { recursive: true });

const read = (f) => fs.readFileSync(path.join(SITE, f), 'utf8').replace(/^\uFEFF/, '').replace(/\r\n/g, '\n');
const attr = (tag, name) => { const m = tag.match(new RegExp(`${name}="([^"]*)"`)); return m ? m[1] : ''; };
// HTML entities -> plain text (Astro escapes again when it writes the page); &amp; last, plus numeric ones like &#039;
const decode = (s) => s.replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&')
  .replace(/&#(\d+);/g, (_, n) => String.fromCharCode(+n)).replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCharCode(parseInt(n, 16))).trim();

const pages = fs.readdirSync(SITE).filter((f) => f.endsWith('.html') && !SKIP.test(f));
let shell = null;
const summary = [];
for (const file of pages) {
  const html = read(file), slug = file.replace(/\.html$/, '');
  const head = html.match(/<head>([\s\S]*?)<\/head>/)[1];
  const bodyTag = html.match(/<body[^>]*>/)[0];
  const preMain = html.slice(html.indexOf(bodyTag) + bodyTag.length, html.indexOf('<main')).trim();
  const mainOpen = html.match(/<main[^>]*>/)[0];
  const main = html.slice(html.indexOf(mainOpen) + mainOpen.length, html.lastIndexOf('</main>'));
  const tail = html.slice(html.lastIndexOf('</main>') + 7, html.lastIndexOf('</body>'));

  const meta = {
    title: decode((head.match(/<title>([\s\S]*?)<\/title>/) || [, ''])[1].trim()),
    description: decode(attr(head.match(/<meta name="description"[^>]*>/)?.[0] || '', 'content')),
    canonical: attr(head.match(/<link rel="canonical"[^>]*>/)?.[0] || '', 'href'),
    themeColor: attr(head.match(/<meta name="theme-color"[^>]*>/)?.[0] || '', 'content') || '#0b2a45',
    page: attr(bodyTag, 'data-page'),
    bodyClass: attr(bodyTag, 'class'),
    // every stylesheet of the page, in order (Google Fonts is in the layout)
    css: [...head.matchAll(/<link rel="stylesheet" href="([^"]+)">/g)].map((m) => m[1]),
    preload: [...head.matchAll(/<link rel="preload" as="image" href="([^"]+)">/g)].map((m) => m[1]),
    // scripts after <main>, in order ({ src, defer }); the inline MEDICA_WP line is in the layout
    scripts: [...tail.matchAll(/<script src="([^"]+)"( defer)?><\/script>/g)].map((m) => ({ src: m[1], defer: !!m[2] })),
  };
  // anything else after </main> besides the footer placeholder and those scripts (should be nothing)
  const rest = tail.replace(/<footer data-site-footer><\/footer>/, '').replace(/<script>window\.MEDICA_WP = \{ static: true \};<\/script>/, '')
    .replace(/<script src="[^"]+"( defer)?><\/script>/g, '').replace(/<!--[\s\S]*?-->/g, '').trim();
  if (rest) meta.extraTail = rest;
  if (mainOpen !== '<main>') meta.mainTag = mainOpen;

  if (!shell) shell = {
    icons: (head.match(/<link rel="icon"[^\n]*/) || [''])[0].trim(),
    preMain: preMain.replace(/\s*<header data-site-header><\/header>\s*$/, ''),
  };
  fs.writeFileSync(path.join(OUT, slug + '.json'), JSON.stringify(meta, null, 2) + '\n');
  fs.writeFileSync(path.join(OUT, slug + '.html'), main.replace(/^\n/, '').replace(/\s+$/, '\n'));
  summary.push(`${slug.padEnd(42)} css ${meta.css.length}  js ${meta.scripts.length}${meta.extraTail ? '  EXTRA TAIL' : ''}`);
}
fs.writeFileSync(path.join(ROOT, 'src/content/shell.json'), JSON.stringify(shell, null, 2) + '\n');

// static files: assets/ and favicon.ico -> public/
const copyDir = (from, to) => {
  fs.mkdirSync(to, { recursive: true });
  for (const e of fs.readdirSync(from, { withFileTypes: true })) {
    const a = path.join(from, e.name), b = path.join(to, e.name);
    if (e.isDirectory()) copyDir(a, b);
    else if (!fs.existsSync(b) || fs.statSync(a).mtimeMs > fs.statSync(b).mtimeMs) fs.copyFileSync(a, b);
  }
};
copyDir(path.join(SITE, 'assets'), path.join(ROOT, 'public/assets'));
fs.copyFileSync(path.join(SITE, 'favicon.ico'), path.join(ROOT, 'public/favicon.ico'));
console.log(summary.join('\n'));
console.log(`\nImported ${pages.length} pages into src/content/pages, assets into public/.`);
