@echo off
rem Opens the map in its own window on the fast graphics card. Keep the black server window open while you use it.
cd /d "%~dp0"
curl -s -o nul http://localhost:5173/ || start "Map server - keep open" cmd /k npm run dev -- --port 5173 --strictPort
:wait
curl -s -o nul http://localhost:5173/ || (timeout /t 1 /nobreak >nul & goto wait)
set "B=%ProgramFiles%\Google\Chrome\Application\chrome.exe"
if not exist "%B%" set "B=%ProgramFiles(x86)%\Google\Chrome\Application\chrome.exe"
if not exist "%B%" set "B=%LOCALAPPDATA%\Google\Chrome\Application\chrome.exe"
if not exist "%B%" set "B=%ProgramFiles(x86)%\Microsoft\Edge\Application\msedge.exe"
start "" "%B%" --user-data-dir="%LOCALAPPDATA%\WhimsicalRealmMap" --no-first-run --no-default-browser-check --force_high_performance_gpu --start-maximized --app=http://localhost:5173/
