@echo off
setlocal
title Video Downloader
cd /d "%~dp0"
set "PATH=%PATH%;%ProgramFiles%\nodejs;%LOCALAPPDATA%\Microsoft\WinGet\Links"

where node >nul 2>nul
if errorlevel 1 (
  echo Installing Node.js...
  winget install --id OpenJS.NodeJS.LTS -e --accept-source-agreements --accept-package-agreements
)
where node >nul 2>nul
if errorlevel 1 goto need_restart
node -e "process.exit(Number(process.versions.node.split('.')[0]) >= 22 ? 0 : 1)"
if errorlevel 1 (
  echo Node.js is too old. Install version 22 or newer from https://nodejs.org then run this file again.
  goto stop
)

where ffmpeg >nul 2>nul
if errorlevel 1 (
  echo Installing ffmpeg...
  winget install --id Gyan.FFmpeg -e --accept-source-agreements --accept-package-agreements
)
where ffmpeg >nul 2>nul
if errorlevel 1 goto need_restart

if not exist bin mkdir bin
if exist bin\yt-dlp.exe (
  echo Checking for yt-dlp updates...
  bin\yt-dlp.exe -U
) else (
  echo Downloading yt-dlp...
  curl -fL -o bin\yt-dlp.tmp https://github.com/yt-dlp/yt-dlp/releases/latest/download/yt-dlp.exe
  if errorlevel 1 (
    echo Could not download yt-dlp. Check your internet connection.
    goto stop
  )
  move /y bin\yt-dlp.tmp bin\yt-dlp.exe >nul
)

if not exist node_modules (
  echo Preparing the app...
  call npm ci --omit=dev
  if errorlevel 1 goto stop
)

set "YTDLP_PATH=%~dp0bin\yt-dlp.exe"
echo.
echo Keep this window open while you use the app.
start "" /b cmd /c "ping -n 4 127.0.0.1 >nul & start http://localhost:3000"
node server.js --lan
goto stop

:need_restart
echo Setup finished installing a program, or could not install it.
echo Close this window and run this file again.

:stop
pause
