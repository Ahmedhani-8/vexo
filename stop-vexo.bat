@echo off
title VEXO Control Panel - Stop
color 0C
cls

echo ============================================
echo   VEXO - Stopping All Development Servers
echo ============================================
echo.

set "STOPPED=0"

echo Looking for VEXO processes...

tasklist /FI "WINDOWTITLE eq VEXO Backend" 2>nul | find /I "cmd.exe" >nul
if %ERRORLEVEL% EQU 0 (
    taskkill /FI "WINDOWTITLE eq VEXO Backend" /F >nul 2>&1
    echo   [STOPPED] VEXO Backend
    set /a STOPPED+=1
) else (
    echo   [SKIP]    VEXO Backend (not running)
)

tasklist /FI "WINDOWTITLE eq VEXO Customer App" 2>nul | find /I "cmd.exe" >nul
if %ERRORLEVEL% EQU 0 (
    taskkill /FI "WINDOWTITLE eq VEXO Customer App" /F >nul 2>&1
    echo   [STOPPED] VEXO Customer App
    set /a STOPPED+=1
) else (
    echo   [SKIP]    VEXO Customer App (not running)
)

tasklist /FI "WINDOWTITLE eq VEXO Super Admin" 2>nul | find /I "cmd.exe" >nul
if %ERRORLEVEL% EQU 0 (
    taskkill /FI "WINDOWTITLE eq VEXO Super Admin" /F >nul 2>&1
    echo   [STOPPED] VEXO Super Admin
    set /a STOPPED+=1
) else (
    echo   [SKIP]    VEXO Super Admin (not running)
)

echo.
echo Checking for orphaned processes on VEXO ports...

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
echo   VEXO servers stopped.
echo ============================================
echo.
pause
