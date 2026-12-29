@echo off
rem Lets friends in other places join. While this window is open, anyone who has the web address it shows can open your game. Close the window to stop.
cd /d "%~dp0"
set "PORT="
for /f %%p in ('node tools/play.mjs --port') do set "PORT=%%p"
if not defined PORT (echo First start the game with start-map.bat, then open this again. & pause & exit /b 1)
where cloudflared >nul 2>nul || (echo This needs the free program "cloudflared". Install it with:  winget install Cloudflare.cloudflared & pause & exit /b 1)
echo.
echo  This puts your game on a public web address through Cloudflare.
echo  Look below for a line with  https://.....trycloudflare.com
echo  Open that address yourself too, make a room there, and send your friends the room link.
echo  Close this window to stop.
echo.
choice /m "Start now"
if errorlevel 2 exit /b 0
cloudflared tunnel --url http://localhost:%PORT%
pause
