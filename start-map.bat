@echo off
rem Double-click to play. Makes the game ready, starts the game server and opens the game. Keep this window open while you play.
title Whimsical Realm - keep this window open while you play
cd /d "%~dp0"
where node >nul 2>nul || (echo Please install Node.js from nodejs.org first. & pause & exit /b 1)
node tools/play.mjs || pause
