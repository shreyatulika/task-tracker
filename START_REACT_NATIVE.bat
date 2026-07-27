@echo off
title Aurevia Expo React Native
cd /d "%~dp0"

where node >nul 2>nul
if errorlevel 1 (
  echo Node.js LTS is required.
  pause
  exit /b 1
)

start "Aurevia Backend" cmd /k "cd /d ""%~dp0"" && node server\server.js"
cd mobile
if not exist .env copy .env.example .env >nul
if not exist node_modules (
  echo Installing Expo dependencies...
  call npm install
  if errorlevel 1 (
    echo Installation failed.
    pause
    exit /b 1
  )
)

echo.
echo Backend: http://localhost:5050
echo Press W after Expo starts to open the React Native web app.
echo.
call npx expo start
