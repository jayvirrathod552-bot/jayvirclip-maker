@echo off
title OpusClip Studio - Smart Launcher
color 0A
cls
echo ======================================================================
echo           OPUSCLIP VIRAL SHORTS GENERATOR - SMART LAUNCHER
echo ======================================================================
echo.
echo Checking server status and opening dashboard...
echo.

cd /d "%~dp0"
node scripts\smart_launch.js

if %ERRORLEVEL% NEQ 0 (
    echo.
    echo Fallback: Starting manually in foreground...
    cd /d "%~dp0frontend"
    call npm.cmd run dev
)
