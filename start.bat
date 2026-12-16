@echo off
title UniPresenca - Launcher
set "PATH=C:\Program Files\nodejs;%PATH%"
echo ===================================================
echo     UniPresenca - Plataforma Universitaria
echo ===================================================
echo.
echo 1. Iniciando Backend NestJS (Porta 3000)...
start "UniPresenca - Backend" cmd /k "set PATH=C:\Program Files\nodejs;%%PATH%% && cd /d %~dp0backend && node dist/src/main.js"

timeout /t 3 /nobreak >nul

echo 2. Iniciando Frontend Vite (Porta 5173)...
start "UniPresenca - Frontend" cmd /k "set PATH=C:\Program Files\nodejs;%%PATH%% && cd /d %~dp0frontend && npm run dev"

echo.
echo ===================================================
echo   Servicos em execucao!
echo   Frontend:     http://localhost:5173
echo   Backend API:  http://localhost:3000/api
echo   Swagger Docs: http://localhost:3000/api/docs
echo ===================================================
echo.
pause
