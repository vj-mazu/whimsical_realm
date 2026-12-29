@echo off
rem Builds the game if needed, starts the game server and opens the game on the fast graphics card. Keep the black server window open while you play.
cd /d "%~dp0"
curl -s http://localhost:8080/ | findstr /c:"Whimsical Realm" >nul && goto open
if not exist node_modules call npm install
call npm run build || (pause & exit /b 1)
start "Game server - keep open" cmd /k node server/server.mjs 8080
set N=0
:wait
curl -s http://localhost:8080/ | findstr /c:"Whimsical Realm" >nul && goto open
set /a N+=1
if %N% geq 30 (echo The game server did not start. Look at its window for the reason. & pause & exit /b 1)
timeout /t 1 /nobreak >nul
goto wait
:open
set "B=%ProgramFiles%\Google\Chrome\Application\chrome.exe"
if not exist "%B%" set "B=%ProgramFiles(x86)%\Google\Chrome\Application\chrome.exe"
if not exist "%B%" set "B=%LOCALAPPDATA%\Google\Chrome\Application\chrome.exe"
if not exist "%B%" set "B=%ProgramFiles(x86)%\Microsoft\Edge\Application\msedge.exe"
start "" "%B%" --user-data-dir="%LOCALAPPDATA%\WhimsicalRealmMap" --no-first-run --no-default-browser-check --force_high_performance_gpu --start-maximized --app=http://localhost:8080/
