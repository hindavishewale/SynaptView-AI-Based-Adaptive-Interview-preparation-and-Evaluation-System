@echo off
echo ========================================
echo  Cognix Frontend Setup
echo ========================================

cd /d "%~dp0"

echo [1/3] Installing dependencies...
npm install

echo [2/3] Installing Tailwind CSS...
npm install -D tailwindcss postcss autoprefixer

echo [3/3] Starting React development server...
npm start

pause
