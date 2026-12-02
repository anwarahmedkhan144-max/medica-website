// Medica Stem Cells — Astro site
// build.format 'file': every page is built as <name>.html at the site root (index.html, knee-surgery-alternative.html …),
// exactly like the old static site, so all existing "something.html" links and the FTP upload keep working.
import { defineConfig } from 'astro/config';

export default defineConfig({
  site: 'https://medicastemcells.com',
  build: { format: 'file' },
  compressHTML: false,      // keep the markup as written (spacing between inline elements matters in a few places)
  trailingSlash: 'ignore',
});
