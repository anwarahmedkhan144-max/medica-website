// one-off: how do the static pages differ (head lines, body tag, what sits around <main>)?
import fs from 'node:fs';
import path from 'node:path';
const SITE = process.argv[2];
const files = fs.readdirSync(SITE).filter(f => f.endsWith('.html') && !/backup/.test(f));
const count = new Map(), pre = new Map(), post = new Map(), bodies = new Map();
for (const f of files) {
  const h = fs.readFileSync(path.join(SITE, f), 'utf8').replace(/^﻿/, '');
  const head = h.match(/<head>([\s\S]*?)<\/head>/)[1];
  for (const line of head.split(/\r?\n/).map(s => s.trim()).filter(Boolean)) {
    const key = line.replace(/<title>.*<\/title>/, '<title>…</title>').replace(/content="[^"]*"/, 'content="…"').replace(/href="https:\/\/medicastemcells[^"]*"/, 'href="…"');
    count.set(key, (count.get(key) || 0) + 1);
  }
  const body = h.match(/<body[^>]*>/)[0].replace(/data-page="[^"]*"/, 'data-page="…"');
  bodies.set(body, (bodies.get(body) || 0) + 1);
  const b = h.indexOf(body.includes('…') ? '<body' : body);
  const preMain = h.slice(h.indexOf('>', h.indexOf('<body')) + 1, h.indexOf('<main')).trim();
  const postMain = h.slice(h.lastIndexOf('</main>') + 7, h.lastIndexOf('</body>')).trim();
  pre.set(preMain, [...(pre.get(preMain) || []), f]);
  post.set(postMain, [...(post.get(postMain) || []), f]);
  if (!/<main/.test(h)) console.log('NO MAIN', f);
}
console.log('pages', files.length);
console.log('\n== head lines (count) ==');
for (const [k, v] of [...count].sort((a, b) => b[1] - a[1])) console.log(String(v).padStart(3), k.slice(0, 170));
console.log('\n== body tags ==');
for (const [k, v] of bodies) console.log(v, k);
console.log('\n== pre-main variants ==', pre.size);
for (const [k, v] of pre) console.log(v.length, JSON.stringify(k.slice(0, 300)), v.length < 6 ? v.join(',') : '');
console.log('\n== post-main variants ==', post.size);
for (const [k, v] of post) console.log(v.length, JSON.stringify(k.slice(0, 600)), v.length < 6 ? v.join(',') : '');
