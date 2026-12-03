# CardioSim B2B - Git Setup & GitHub Upload Script (PowerShell)
Write-Host "===============================================================================" -ForegroundColor Cyan
Write-Host "       CONFIGURACION Y SUBIDA A REPOSITORIO PRIVADO DE GITHUB (PowerShell)     " -ForegroundColor Cyan
Write-Host "           CardioSim B2B - Fisiologia II / Yachay Tech                         " -ForegroundColor Cyan
Write-Host "===============================================================================" -ForegroundColor Cyan
Write-Host ""

# 1. Check Git
$gitCmd = Get-Command git -ErrorAction SilentlyContinue
if (-not $gitCmd) {
    Write-Host "[ERROR] Git no esta instalado o no se encuentra en el PATH." -ForegroundColor Red
    Write-Host "Por favor instale Git desde https://git-scm.com/" -ForegroundColor Yellow
    Read-Host "Presione Enter para salir"
    exit 1
}

# 2. Git init
Write-Host "[1/4] Inicializando repositorio Git local..." -ForegroundColor Green
$gitDir = Join-Path $PSScriptRoot ".git"
if (-not (Test-Path $gitDir)) {
    git -C $PSScriptRoot init
    Write-Host "Repositorio inicializado." -ForegroundColor Green
} else {
    Write-Host "Repositorio Git ya existente." -ForegroundColor Green
}

# 3. Author identity
Write-Host ""
Write-Host "[2/4] Verificando configuracion de identidad de Git..." -ForegroundColor Green
$authorName = git -C $PSScriptRoot config user.name
if (-not $authorName) {
    Write-Host "Configurando autor local por defecto para el repositorio..." -ForegroundColor Yellow
    git -C $PSScriptRoot config user.name "Yachay Tech Student"
    git -C $PSScriptRoot config user.email "biomedical@yachaytech.edu.ec"
}

# 4. Git add & commit
Write-Host ""
Write-Host "[3/4] Preparando archivos (git add) y creando commit formal..." -ForegroundColor Green
git -C $PSScriptRoot add .
git -C $PSScriptRoot commit -m "feat: initial release of CardioSim B2B electrophysiology simulation system and clinical prediction"
git -C $PSScriptRoot branch -M main

# 5. Remote and push
Write-Host ""
Write-Host "[4/4] Configuracion del Repositorio Remoto de GitHub" -ForegroundColor Green
Write-Host ""
Write-Host "Opcion A: Si tiene instalado GitHub CLI (gh), puede crear el repositorio privado automaticamente ejecutando:"
Write-Host "   gh repo create cardiosim-b2b --private --source=. --remote=origin --push" -ForegroundColor Yellow
Write-Host ""
Write-Host "Opcion B: Si ya creo un repositorio PRIVADO vacio en https://github.com/new:"
$repoUrl = Read-Host "Pegue la URL de su repositorio de GitHub (ejemplo: https://github.com/usuario/mi-repo-privado.git)"

if ([string]::IsNullOrWhiteSpace($repoUrl)) {
    Write-Host "[AVISO] No se ingreso URL. Puede vincularlo mas tarde ejecutando:" -ForegroundColor Yellow
    Write-Host "   git remote add origin <SU_URL_DE_GITHUB>"
    Write-Host "   git push -u origin main"
} else {
    git -C $PSScriptRoot remote remove origin 2>$null
    git -C $PSScriptRoot remote add origin $repoUrl
    Write-Host "Subiendo codigo a rama main..." -ForegroundColor Green
    git -C $PSScriptRoot push -u origin main
    if ($LASTEXITCODE -eq 0) {
        Write-Host ""
        Write-Host "[EXITO] El proyecto se ha subido correctamente a su repositorio PRIVADO de GitHub!" -ForegroundColor Green
    } else {
        Write-Host ""
        Write-Host "[AVISO] Verifique sus credenciales de GitHub / Personal Access Token y vuelva a intentar con:" -ForegroundColor Yellow
        Write-Host "   git push -u origin main"
    }
}

Write-Host ""
Write-Host "===============================================================================" -ForegroundColor Cyan
Read-Host "Presione Enter para finalizar"
