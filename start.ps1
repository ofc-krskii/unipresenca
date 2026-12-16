$env:Path = "C:\Program Files\nodejs;" + $env:Path
$rootDir = $PSScriptRoot

Write-Host "===================================================" -ForegroundColor Cyan
Write-Host "    UniPresença - Plataforma Universitária" -ForegroundColor White
Write-Host "===================================================" -ForegroundColor Cyan
Write-Host ""

Write-Host "1. Iniciando Backend NestJS (Porta 3000)..." -ForegroundColor Yellow
Start-Process powershell -ArgumentList "-NoExit", "-Command", "`$env:Path = 'C:\Program Files\nodejs;' + `$env:Path; Set-Location '$rootDir\backend'; node dist/src/main.js"

Start-Sleep -Seconds 3

Write-Host "2. Iniciando Frontend Vite (Porta 5173)..." -ForegroundColor Yellow
Start-Process powershell -ArgumentList "-NoExit", "-Command", "`$env:Path = 'C:\Program Files\nodejs;' + `$env:Path; Set-Location '$rootDir\frontend'; npm run dev"

Write-Host ""
Write-Host "===================================================" -ForegroundColor Green
Write-Host "  Serviços em execução!" -ForegroundColor Green
Write-Host "  Frontend:     http://localhost:5173" -ForegroundColor Cyan
Write-Host "  Backend API:  http://localhost:3000/api" -ForegroundColor Cyan
Write-Host "  Swagger Docs: http://localhost:3000/api/docs" -ForegroundColor Cyan
Write-Host "===================================================" -ForegroundColor Green
Write-Host ""
