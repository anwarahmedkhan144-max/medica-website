# Runs the Astro site live at http://localhost:8780 (started at sign-in by the Windows task "Medica localhost").
# Pages update on refresh after you save a file. Logs: scripts\localhost-8780.log
Set-Location (Split-Path $PSScriptRoot -Parent)
$env:Path = [Environment]::GetEnvironmentVariable('Path', 'Machine') + ';' + [Environment]::GetEnvironmentVariable('Path', 'User')
& npx.cmd astro dev --port 8780 --host 127.0.0.1 *> (Join-Path $PSScriptRoot 'localhost-8780.log')
