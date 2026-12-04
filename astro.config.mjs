// Medica Stem Cells — Astro site
// build.format 'file': every page is built as <name>.html at the site root (index.html, knee-surgery-alternative.html …),
// exactly like the old static site, so all existing "something.html" links and the FTP upload keep working.
import { defineConfig } from 'astro/config';
import { readdir, readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { transform } from 'esbuild';

// Page speed: after a build, every .css and .js file in dist/assets is minified (comments and spacing removed, so they
// download faster). Only the built copy changes; the readable files in public/assets stay as they are.
// Top-level names are kept (the scripts share globals such as MEDICA), and no syntax is rewritten (target esnext).
const minifyAssets = {
  name: 'medica-minify-assets',
  hooks: {
    'astro:build:done': async ({ dir, logger }) => {
      const root = join(fileURLToPath(dir), 'assets');
      let before = 0, after = 0, n = 0;
      const walk = async (d) => {
        for (const e of await readdir(d, { withFileTypes: true })) {
          const p = join(d, e.name);
          if (e.isDirectory()) { await walk(p); continue; }
          const loader = e.name.endsWith('.css') ? 'css' : e.name.endsWith('.js') ? 'js' : null;
          if (!loader || e.name.endsWith('.min.js')) continue;
          const src = await readFile(p, 'utf8');
          try {
            const out = await transform(src, { loader, minify: true, target: 'esnext', legalComments: 'none', charset: 'utf8' });
            if (out.code.length < src.length) { await writeFile(p, out.code); before += src.length; after += out.code.length; n++; }
          } catch (err) { logger.warn(`not minified (left as is): ${p} — ${err.message.split('\n')[0]}`); }
        }
      };
      await walk(root);
      logger.info(`minified ${n} css/js files: ${Math.round(before / 1024)} KB -> ${Math.round(after / 1024)} KB`);
    },
  },
};

export default defineConfig({
  site: 'https://medicastemcells.com',
  build: { format: 'file' },
  compressHTML: false,      // keep the markup as written (spacing between inline elements matters in a few places)
  trailingSlash: 'ignore',
  integrations: [minifyAssets],
});
