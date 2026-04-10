@echo off
title SERVIDOR TERMINAL HACKER - STATUS: ATIVO
mode con: cols=100 lines=30
color 0a

echo ============================================================
echo           INICIALIZANDO INFRAESTRUTURA DE REDE
echo ============================================================
echo [STATUS] Verificando Node.js...
node -v >nul 2>&1
if %errorlevel% neq 0 (
    color 0c
    echo [ERRO] Node.js nao encontrado! Instale em nodejs.org
    pause
    exit
)

echo [STATUS] Carregando Banco de Dados e Configuracoes...
echo [STATUS] Servidor iniciando em http://localhost:3000
echo ============================================================
echo.

:: Inicia o servidor Node.js
node server.js

:: Se o servidor cair ou for fechado, avisa o usuario
echo.
echo ============================================================
echo [AVISO] O servidor foi interrompido.
pause