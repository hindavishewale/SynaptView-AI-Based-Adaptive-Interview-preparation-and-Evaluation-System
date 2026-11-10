@echo off
echo ========================================
echo  Cognix Backend Setup
echo ========================================

cd /d "%~dp0"

echo [1/4] Creating virtual environment...
python -m venv venv

echo [2/4] Activating and installing dependencies...
call venv\Scripts\activate.bat
pip install -r requirements.txt

echo [3/4] Running migrations...
python manage.py makemigrations
python manage.py migrate

echo [4/4] Starting Django server...
python manage.py runserver 0.0.0.0:8000

pause
