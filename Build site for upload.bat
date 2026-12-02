@echo off
rem Builds the finished website into the "dist" folder. Upload the CONTENTS of dist by FTP to publish.
cd /d "%~dp0"
call npm run build
echo.
echo Done. Upload everything inside the "dist" folder.
start "" "%~dp0dist"
pause
