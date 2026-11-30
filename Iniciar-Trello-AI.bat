@echo off
setlocal EnableExtensions
TITLE Trello AI - Kanban Inteligente ^& Produtividade Local
COLOR 0B

set "PROJECT_DIR=%~dp0"
cd /d "%PROJECT_DIR%"

cls
echo ================================================================================
echo               TRELLO AI - KANBAN INTELIGENTE ^& PRODUTIVIDADE LOCAL
echo ================================================================================
echo.
echo   [+] Diretorio do Projeto: %PROJECT_DIR%
echo   [+] URL da Aplicacao:     http://localhost:3000
echo.
echo ================================================================================

:: 1. Verificar Node.js
where node >nul 2>&1
if %ERRORLEVEL% NEQ 0 (
    COLOR 0C
    echo [ERRO] Node.js nao foi encontrado no PATH do sistema.
    echo Instale o Node.js v18 ou superior para executar.
    pause
    exit /b 1
)

:: 2. Verificar se o Ollama local esta ativo
echo [*] Verificando conexao com motor de IA Local (Ollama)...
curl -s --connect-timeout 2 http://127.0.0.1:11434/api/tags >nul 2>&1
if %ERRORLEVEL% EQU 0 (
    echo [OK] Ollama ativo em http://127.0.0.1:11434
    echo      Modelo configurado: qwen2.5:14b / llama3.1:8b (100%% Offline)
) else (
    echo [AVISO] Ollama nao respondeu na porta 11434.
    echo         O Trello AI usara o motor semantico nativo (Fallback Offline).
)

:: 3. Garantir porta 3000 livre de processos zumbis
echo [*] Verificando e liberando porta 3000...
for /f "tokens=5" %%a in ('netstat -aon 2^>nul ^| findstr ":3000" ^| findstr "LISTENING"') do (
    taskkill /F /PID %%a >nul 2>&1
)

echo.
echo ================================================================================
echo [*] Iniciando servidor Next.js em http://localhost:3000 ...
echo [*] Abrindo o navegador automaticamente em 4 segundos...
echo [*] Para encerrar a aplicacao, pressione Ctrl + C nesta janela.
echo ================================================================================
echo.

:: Abrir navegador em segundo plano
start "" powershell -Command "Start-Sleep -Seconds 4; Start-Process 'http://localhost:3000'"

:: Iniciar aplicacao
npm run dev
