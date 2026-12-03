@echo off
TITLE CardioSim B2B - Sistema de Simulacion Electrofisiologica ECG
COLOR 0B

echo ===============================================================================
echo                CARDIOSIM B2B - PLATAFORMA ELECTROFISIOLOGICA
echo            Ingenieria Biomedica / Fisiologia II - Yachay Tech
echo ===============================================================================
echo.

echo [1/3] Verificando dependencias de Python y Node.js...
python --version >nul 2>&1
if %errorlevel% neq 0 (
    echo [AVISO] Python no esta disponible en PATH. Abriendo version Standalone portable...
    start "" "%~dp0standalone\index.html"
    exit /b 0
)

node --version >nul 2>&1
if %errorlevel% neq 0 (
    echo [AVISO] Node.js no esta disponible en PATH. Abriendo version Standalone portable...
    start "" "%~dp0standalone\index.html"
    exit /b 0
)

echo [2/3] Iniciando Servidor Backend FastAPI (Puerto 8000)...
start "CardioSim Backend API (FastAPI)" cmd /k "cd /d %~dp0backend && pip install -r requirements.txt && python -m uvicorn app.main:app --host 127.0.0.1 --port 8000 --reload"

echo [3/3] Iniciando Servidor Frontend Vite React (Puerto 5173)...
start "CardioSim Frontend (React 18)" cmd /k "cd /d %~dp0frontend && npm install && npm run dev"

echo.
echo Esperando inicializacion de servicios (5 segundos)...
timeout /t 5 >nul 2>&1 || ping 127.0.0.1 -n 6 >nul

echo Abriendo navegador en la aplicacion...
start "" "http://localhost:5173"

echo.
echo ===============================================================================
echo [EXITO] Sistema iniciado correctamente.
echo   - Frontend: http://localhost:5173
echo   - Backend API Docs: http://127.0.0.1:8000/docs
echo   - Standalone Offline: %~dp0standalone\index.html
echo ===============================================================================
pause
