# CardioSim B2B - One-Click Launcher (PowerShell)
Write-Host "===============================================================================" -ForegroundColor Cyan
Write-Host "               CARDIOSIM B2B - PLATAFORMA ELECTROFISIOLOGICA (PowerShell)      " -ForegroundColor Cyan
Write-Host "           Ingenieria Biomedica / Fisiologia II - Yachay Tech                  " -ForegroundColor Cyan
Write-Host "===============================================================================" -ForegroundColor Cyan
Write-Host ""

$standalonePath = Join-Path $PSScriptRoot "standalone\index.html"
$backendPath = Join-Path $PSScriptRoot "backend"
$frontendPath = Join-Path $PSScriptRoot "frontend"

# Check Python
$pythonCmd = Get-Command python -ErrorAction SilentlyContinue
if (-not $pythonCmd) {
    Write-Host "[AVISO] Python no esta disponible en PATH. Abriendo version Standalone portable..." -ForegroundColor Yellow
    Start-Process $standalonePath
    exit 0
}

# Check Node
$nodeCmd = Get-Command node -ErrorAction SilentlyContinue
if (-not $nodeCmd) {
    Write-Host "[AVISO] Node.js no esta disponible en PATH. Abriendo version Standalone portable..." -ForegroundColor Yellow
    Start-Process $standalonePath
    exit 0
}

Write-Host "[1/3] Iniciando Servidor Backend FastAPI (Puerto 8000)..." -ForegroundColor Green
Start-Process cmd -ArgumentList "/k cd /d `"$backendPath`" && pip install -r requirements.txt && python -m uvicorn app.main:app --host 127.0.0.1 --port 8000 --reload"

Write-Host "[2/3] Iniciando Servidor Frontend Vite React (Puerto 5173)..." -ForegroundColor Green
Start-Process cmd -ArgumentList "/k cd /d `"$frontendPath`" && npm install && npm run dev"

Write-Host ""
Write-Host "Esperando inicializacion de servicios (5 segundos)..." -ForegroundColor Green
Start-Sleep -Seconds 5

Write-Host "Abriendo navegador en la aplicacion..." -ForegroundColor Green
Start-Process "http://localhost:5173"

Write-Host ""
Write-Host "===============================================================================" -ForegroundColor Cyan
Write-Host "[EXITO] Sistema iniciado correctamente." -ForegroundColor Green
Write-Host "  - Frontend: http://localhost:5173"
Write-Host "  - Backend API Docs: http://127.0.0.1:8000/docs"
Write-Host "  - Standalone Offline: $standalonePath"
Write-Host "===============================================================================" -ForegroundColor Cyan
Read-Host "Presione Enter para finalizar este script (los servidores continuaran corriendo)"
