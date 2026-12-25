@echo off
title Tablio Launcher

echo ============================================
echo   Tablio - One-Click Development Startup
echo ============================================
echo.

set PROJECT_ROOT=%~dp0

set BACKEND_DIR=%PROJECT_ROOT%
set CUSTOMER_DIR=%PROJECT_ROOT%customer-app
set SUPERADMIN_DIR=%PROJECT_ROOT%super-admin

echo [1/3] Starting Laravel Backend...
start "Tablio Backend" cmd /k "cd /d %BACKEND_DIR% && php artisan serve --host=127.0.0.1 --port=8000"

timeout /t 2 >nul

echo [2/3] Starting Customer App...
start "Tablio Customer App" cmd /k "cd /d %CUSTOMER_DIR% && npm run dev"

timeout /t 2 >nul

echo [3/3] Starting Super Admin Dashboard...
start "Tablio Super Admin" cmd /k "cd /d %SUPERADMIN_DIR% && npm run dev"

echo.
echo ============================================
echo Tablio Servers Started Successfully
echo ============================================
echo.
echo Backend:
echo http://127.0.0.1:8000
echo.
echo Customer:
echo http://localhost:5173
echo.
echo Super Admin (Admin + Owner):
echo http://localhost:5175

pause
