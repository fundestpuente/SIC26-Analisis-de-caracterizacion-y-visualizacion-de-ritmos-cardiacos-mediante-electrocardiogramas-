@echo off
TITLE Subir a Repositorio Privado de GitHub - CardioSim B2B
COLOR 0A

echo ===============================================================================
echo        CONFIGURACION Y SUBIDA A REPOSITORIO PRIVADO DE GITHUB
echo            CardioSim B2B - Fisiologia II / Yachay Tech
echo ===============================================================================
echo.

git --version >nul 2>&1
if %errorlevel% neq 0 (
    echo [ERROR] Git no esta instalado o no se encuentra en el PATH.
    echo Por favor instale Git desde https://git-scm.com/
    pause
    exit /b 1
)

echo [1/4] Inicializando repositorio Git local...
if not exist "%~dp0.git" (
    git init
    echo Repositorio inicializado.
) else (
    echo Repositorio Git ya existente.
)

echo.
echo [2/4] Verificando configuracion de identidad de Git...
git config user.name >nul 2>&1
if %errorlevel% neq 0 (
    echo Configurando autor local por defecto para el repositorio...
    git config user.name "Yachay Tech Student"
    git config user.email "biomedical@yachaytech.edu.ec"
)

echo.
echo [3/4] Preparando archivos (git add) y creando commit formal...
git add .
git commit -m "feat: initial release of CardioSim B2B electrophysiology simulation system and clinical prediction"
git branch -M main

echo.
echo [4/4] Configuracion del Repositorio Remoto de GitHub
echo.
echo Opcion A: Si tiene instalado GitHub CLI (gh), puede crear el repositorio privado automaticamente ejecutando:
echo    gh repo create cardiosim-b2b --private --source=. --remote=origin --push
echo.
echo Opcion B: Si ya creo un repositorio PRIVADO vacio en https://github.com/new:
echo.
set /p REPO_URL="Pegue la URL de su repositorio de GitHub (ejemplo: https://github.com/usuario/mi-repo-privado.git): "

if "%REPO_URL%"=="" (
    echo [AVISO] No se ingreso URL. Puede vincularlo mas tarde ejecutando:
    echo    git remote add origin ^<SU_URL_DE_GITHUB^>
    echo    git push -u origin main
) else (
    git remote remove origin >nul 2>&1
    git remote add origin %REPO_URL%
    echo Subiendo codigo a rama main...
    git push -u origin main
    if %errorlevel% equ 0 (
        echo.
        echo [EXITO] El proyecto se ha subido correctamente a su repositorio PRIVADO de GitHub!
    ) else (
        echo.
        echo [AVISO] Verifique sus credenciales de GitHub / Personal Access Token y vuelva a intentar con:
        echo    git push -u origin main
    )
)

echo.
echo ===============================================================================
pause
