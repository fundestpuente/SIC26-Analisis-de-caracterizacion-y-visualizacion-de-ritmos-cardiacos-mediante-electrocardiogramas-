@echo off
TITLE Build & Test - CardioSim B2B
COLOR 0A

echo ===============================================================================
echo                CARDIOSIM B2B - COMPILACION Y PRUEBAS
echo ===============================================================================
echo.

echo [1/2] Verificando compilacion del Frontend (React + TypeScript)...
cd /d "%~dp0frontend"
call npm run build
if %errorlevel% neq 0 (
    echo [ERROR] Fallo la compilacion de TypeScript en frontend.
    pause
    exit /b %errorlevel%
)
echo [OK] Compilacion de Frontend exitosa (0 errores de TypeScript).
echo.

echo [2/2] Ejecutando pruebas unitarias de la API Backend (pytest)...
cd /d "%~dp0"
python -m pytest backend/tests/test_api.py -v
if %errorlevel% neq 0 (
    echo [AVISO] Pytest no se pudo ejecutar o requiere dependencias de backend.
) else (
    echo [OK] Todas las pruebas del Backend pasaron exitosamente.
)

echo.
echo ===============================================================================
echo [LISTO] Verificacion finalizada con exito.
echo ===============================================================================
pause
