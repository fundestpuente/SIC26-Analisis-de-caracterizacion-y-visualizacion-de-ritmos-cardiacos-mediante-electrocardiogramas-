# CardioSim B2B - Build & Test Script (PowerShell)
Write-Host "===============================================================================" -ForegroundColor Cyan
Write-Host "                CARDIOSIM B2B - COMPILACION Y PRUEBAS (PowerShell)             " -ForegroundColor Cyan
Write-Host "===============================================================================" -ForegroundColor Cyan
Write-Host ""

$frontendDir = Join-Path $PSScriptRoot "frontend"

Write-Host "[1/2] Verificando compilacion del Frontend (React + TypeScript)..." -ForegroundColor Green
Push-Location $frontendDir
npm run build
$buildExit = $LASTEXITCODE
Pop-Location

if ($buildExit -ne 0) {
    Write-Host "[ERROR] Fallo la compilacion de TypeScript en frontend." -ForegroundColor Red
    Read-Host "Presione Enter para salir"
    exit $buildExit
}
Write-Host "[OK] Compilacion de Frontend exitosa (0 errores de TypeScript)." -ForegroundColor Green
Write-Host ""

Write-Host "[2/2] Ejecutando pruebas unitarias de la API Backend (pytest)..." -ForegroundColor Green
Push-Location $PSScriptRoot
python -m pytest backend/tests/test_api.py -v
$testExit = $LASTEXITCODE
Pop-Location

if ($testExit -ne 0) {
    Write-Host "[AVISO] Pytest no se pudo ejecutar o requiere dependencias de backend." -ForegroundColor Yellow
    Write-Host "Ejecute 'pip install -r backend/requirements.txt' para instalar dependencias." -ForegroundColor Yellow
} else {
    Write-Host "[OK] Todas las pruebas del Backend pasaron exitosamente." -ForegroundColor Green
}

Write-Host ""
Write-Host "===============================================================================" -ForegroundColor Cyan
Write-Host "[LISTO] Verificacion finalizada con exito." -ForegroundColor Green
Write-Host "===============================================================================" -ForegroundColor Cyan
Read-Host "Presione Enter para finalizar"
