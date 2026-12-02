@echo off
rem Live preview of the Astro site at http://localhost:4321 (pages reload when you save). Close this window to stop it.
cd /d "%~dp0"
start "" http://localhost:4321
npm run dev
