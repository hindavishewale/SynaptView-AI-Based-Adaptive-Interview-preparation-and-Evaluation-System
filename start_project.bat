@echo off
cd /d "%~dp0"

echo =====================================================
echo Starting Cognix project...
echo =====================================================

REM Backend
cd backend
call venv\Scripts\activate
python manage.py migrate
start "Cognix Backend" cmd /k "cd /d "%~dp0backend" && call venv\Scripts\activate && python manage.py runserver 0.0.0.0:8000"

REM Frontend
cd /d "%~dp0frontend"
start "Cognix Frontend" cmd /k "cd /d "%~dp0frontend" && npm start"

echo.
echo Backend: http://localhost:8000
echo Frontend: http://localhost:3000
echo.
echo Project is running.
exit /b 0
