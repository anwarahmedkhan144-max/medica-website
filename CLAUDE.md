# Medica Stem Cells website — Astro version

Read this first. This is the **Astro** version of the Medica site, and since 2 December 2026 it is **the main copy:
make all edits here.** Don't run `npm run import-static` unless you really mean to replace this copy's pages and assets
with the old static folder's versions. It builds the same 38 pages as the static site in
`Desktop\Medicawebsite` (kept as a backup and as the home of the PowerShell condition-page builder), with one shared layout.
The design, components, tokens and content rules in `Desktop\Medicawebsite\CLAUDE.md` still apply — read its "Brand /
design system", "Components" and "Rules" sections. That file's "no build tools" rule no longer applies: the site now builds with Astro.

Astro **5.18** (pinned). Astro 7 needs Microsoft's Visual C++ Redistributable, which is not installed on this PC; once it is,
`npm install astro@latest` can upgrade.

## Viewing the site: http://localhost:8780

The Windows task **"Medica localhost"** (runs at sign-in) starts `scripts/localhost-8780.ps1`, which runs this Astro site
live at **http://localhost:8780** — the address the owner always uses. Save a file, refresh the browser, see the change.
(Until 2 Dec 2026 that task served the old static folder.) Log: `scripts/localhost-8780.log`. Double-clicking the `.html`
files in `src/site/pages` does NOT show the page (they are content only, no styles) — use localhost:8780.

## Commands (run in this folder, or double-click the .bat files)

| | |
|---|---|
| `npm run dev` (Start Astro preview.bat) | live preview at http://localhost:4321 — pages reload as you save |
| `npm run build` (Build site for upload.bat) | builds the finished site into `dist/` |
| `npm run preview` | serves `dist/` at http://localhost:4322 to check the build |
| `npm run import-static` | re-imports pages + assets from `Desktop\Medicawebsite` (overwrites src/site/pages and public/assets) |
| `node scripts/compare.mjs` | after a build: checks every page in `dist/` against the static site |

## GitHub

**Public** repo: https://github.com/anwarahmedkhan144-max/medica-website (branch `main`) — anyone can read it, so never
commit passwords, API keys, form/email service credentials or patient information. Git + GitHub CLI are installed
(`C:\Program Files\Git`, `C:\Program Files\GitHub CLI`); the PC is signed in as anwarahmedkhan144-max. Commits use the
GitHub no-reply address. `node_modules/`, `dist/` and `.astro/` are not committed (`npm install` / `npm run build` recreate them).
Save work with `git add -A`, `git commit -m "…"`, `git push`.

## Publishing

`npm run build`, then upload **the contents of `dist/`** by FTP, exactly as the static folder was uploaded before
(`Desktop\Medicawebsite\README.txt`). Pages keep their names (`index.html`, `knee-surgery-alternative.html` …) because
`astro.config.mjs` uses `build.format: 'file'`, so every existing link keeps working.

## How it is put together

```
astro.config.mjs            build.format 'file' (pages built as name.html), compressHTML off
src/layouts/Base.astro      the shared skeleton of every page: head (title, description, canonical, theme colour,
                            favicons, Google Fonts, stylesheets), #files-missing notice, header + footer placeholders,
                            window.MEDICA_WP and the scripts, in order
src/site/shell.json      favicon links + the #files-missing notice (used by Base.astro)
src/site/pages/<p>.json  one page's settings: title, description, canonical, page (body data-page), bodyClass,
                            css (stylesheets in order), preload, scripts ({ src, defer } in order)
src/site/pages/<p>.html  what goes inside <main> for that page — the page's own content
src/lib/pages.ts            reads all of the above
src/pages/index.astro       the homepage (index.json + index.html)
src/pages/[page].astro      every other page, built as <page>.html
public/                     copied as-is: assets/ (css, js, img, knee-hero, video, 3D models) + favicon.ico
scripts/                    import-static.mjs, compare.mjs, survey.mjs
```

The header, mega menu, footer and dynamic blocks are still drawn in the browser by `public/assets/js/site.js`,
`menu.js` etc. from `public/assets/js/data.js` — edit those as before (now under `public/assets/`).

## Everyday edits

- **Text / sections of a page**: edit `src/site/pages/<page>.html`.
- **Title, description, stylesheets or scripts of a page**: edit `src/site/pages/<page>.json`.
- **Something on every page** (head tags, fonts, the scripts block): edit `src/layouts/Base.astro`.
- **Styles / scripts / images**: `public/assets/…` (new page styles → `public/assets/css/custom.css`).
- **New page**: add `src/site/pages/new-page.json` + `new-page.html` (copy a similar page's pair); it is built as
  `new-page.html` automatically. Add it to the menu in `public/assets/js/menu.js` / footer in `public/assets/js/data.js`.

## The 29 generated condition pages

Their HTML was made by `Desktop\Medicawebsite\.claude\build-conditions.ps1` and imported here. Two ways to change them:
1. Small edits: edit `src/site/pages/<condition>.html` directly here.
2. Bigger / all-pages changes: change the PowerShell builder in the static site, rebuild there, then `npm run import-static`
   here. **Careful:** importing overwrites every page in src/site/pages and the files in public/assets with the static
   site's versions, so make edits in one place only. Until the builder is moved into Astro, the static site stays the
   source for those pages.

Next steps that would make it "more Astro" (not done yet): turn repeated blocks (insurance card, CTA band, related
articles, the condition-page sections) into components in `src/components/`, and move the condition-page builder
from PowerShell into an Astro template that reads `Desktop\Medicawebsite\.claude\conditions/*.json`.
