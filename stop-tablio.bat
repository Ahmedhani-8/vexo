@echo off
title Tablio Control Panel - Stop
color 0C
cls

echo ============================================
echo   Tablio - Stopping All Development Servers
echo ============================================
echo.

set "STOPPED=0"

echo Looking for Tablio processes...

tasklist /FI "WINDOWTITLE eq Tablio Backend" 2>nul | find /I "cmd.exe" >nul
if %ERRORLEVEL% EQU 0 (
    taskkill /FI "WINDOWTITLE eq Tablio Backend" /F >nul 2>&1
    echo   [STOPPED] Tablio Backend
    set /a STOPPED+=1
) else (
    echo   [SKIP]    Tablio Backend (not running)
)

tasklist /FI "WINDOWTITLE eq Tablio Customer App" 2>nul | find /I "cmd.exe" >nul
if %ERRORLEVEL% EQU 0 (
    taskkill /FI "WINDOWTITLE eq Tablio Customer App" /F >nul 2>&1
    echo   [STOPPED] Tablio Customer App
    set /a STOPPED+=1
) else (
    echo   [SKIP]    Tablio Customer App (not running)
)

tasklist /FI "WINDOWTITLE eq Tablio Super Admin" 2>nul | find /I "cmd.exe" >nul
if %ERRORLEVEL% EQU 0 (
    taskkill /FI "WINDOWTITLE eq Tablio Super Admin" /F >nul 2>&1
    echo   [STOPPED] Tablio Super Admin
    set /a STOPPED+=1
) else (
    echo   [SKIP]    Tablio Super Admin (not running)
)

echo.
echo Checking for orphaned processes on Tablio ports...

for /f "tokens=5" %%a in ('netstat -aon ^| findstr :8000 ^| findstr LISTENING 2^>nul') do (
    taskkill /PID %%a /F >nul 2>&1
    echo   [KILLED]  Orphaned process on port 8000 (PID: %%a)
    set /a STOPPED+=1
)

for /f "tokens=5" %%a in ('netstat -aon ^| findstr :5173 ^| findstr LISTENING 2^>nul') do (
    taskkill /PID %%a /F >nul 2>&1
    echo   [KILLED]  Orphaned process on port 5173 (PID: %%a)
    set /a STOPPED+=1
)

for /f "tokens=5" %%a in ('netstat -aon ^| findstr :5175 ^| findstr LISTENING 2^>nul') do (
    taskkill /PID %%a /F >nul 2>&1
    echo   [KILLED]  Orphaned process on port 5175 (PID: %%a)
    set /a STOPPED+=1
)

echo.
echo ============================================
echo   Tablio servers stopped.
echo ============================================
echo.
pause
