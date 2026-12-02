// Checks the Astro build (dist/) against the static site: same <main>, same stylesheets / scripts in the same order,
// same title / description / canonical / body attributes.   node scripts/compare.mjs [static-site]
import fs from 'node:fs';
import path from 'node:path';
const SITE = process.argv[2] || 'C:/Users/HI/Desktop/Medicawebsite';
const DIST = path.resolve('dist');
const norm = (s) => s.replace(/^\uFEFF/, '').replace(/\r\n/g, '\n').replace(/\s+/g, ' ').trim();
const pick = (h) => ({
  title: (h.match(/<title>([\s\S]*?)<\/title>/) || [])[1]?.trim(),
  desc: (h.match(/<meta name="description" content="([^"]*)"/) || [])[1],
  canon: (h.match(/<link rel="canonical" href="([^"]*)"/) || [])[1],
  body: (h.match(/<body([^>]*)>/) || [])[1].replace(/\s+/g, ' ').trim(),
  css: [...h.matchAll(/<link rel="stylesheet" href="(assets[^"]+)"/g)].map((m) => m[1]).join(' '),
  js: [...h.matchAll(/<script[^>]* src="([^"]+)"/g)].map((m) => m[1]).join(' '),
  main: norm(h.slice(h.indexOf('<main>') + 6, h.lastIndexOf('</main>'))),
});
let bad = 0;
const files = fs.readdirSync(DIST).filter((f) => f.endsWith('.html'));
for (const f of files) {
  const a = pick(fs.readFileSync(path.join(SITE, f), 'utf8')), b = pick(fs.readFileSync(path.join(DIST, f), 'utf8'));
  const diffs = Object.keys(a).filter((k) => {
    // compare as text: the same characters may be written as different entities (&amp; / &#38;)
    const text = (s) => (s || '').replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#(\d+);/g, (_, n) => String.fromCharCode(+n)).replace(/&amp;/g, '&').replace(/&#(\d+);/g, (_, n) => String.fromCharCode(+n)).trim();
    if (k === 'desc' || k === 'title') return text(a[k]) !== text(b[k]);
    return (a[k] || '') !== (b[k] || '');
  });
  if (diffs.length) { bad++; console.log(f, 'DIFFERS:', diffs.join(', ')); for (const k of diffs) if (k !== 'main') console.log('   old:', a[k], '\n   new:', b[k]); else { let i = 0; while (i < a.main.length && a.main[i] === b.main[i]) i++; console.log('   main @' + i, '\n   old:', a.main.slice(i - 40, i + 120), '\n   new:', b.main.slice(i - 40, i + 120)); } }
}
console.log(`${files.length} pages compared, ${bad} with differences.`);
