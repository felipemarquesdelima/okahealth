@echo off
setlocal
cd /d "%~dp0"

echo Okamed Academy - modo publico com ngrok

where node >nul 2>nul
if errorlevel 1 (
  echo Node.js nao foi encontrado. Instale o Node.js 22 ou superior.
  pause
  exit /b 1
)

where npm >nul 2>nul
if errorlevel 1 (
  echo npm nao foi encontrado. Instale o npm 10 ou superior.
  pause
  exit /b 1
)

if not exist "node_modules" (
  echo Instalando dependencias...
  call npm install
  if errorlevel 1 (
    echo Falha ao instalar dependencias.
    pause
    exit /b 1
  )
)

if not exist ".env" (
  copy ".env.example" ".env" >nul
  echo Arquivo .env criado a partir do .env.example.
  echo Edite o .env e preencha NGROK_AUTHTOKEN para iniciar o tunel automaticamente.
)

echo.
echo Se o ngrok pedir token, coloque NGROK_AUTHTOKEN no .env.
echo O link publico aparecera como "Link publico" ou "Forwarding".
echo.

call npm run dev:public
pause
