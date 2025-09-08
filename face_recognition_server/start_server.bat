@echo off
echo Starting Face Recognition Server...
echo ================================

REM Check if Python is installed
python --version >nul 2>&1
if errorlevel 1 (
    echo Error: Python is not installed or not in PATH
    pause
    exit /b 1
)

REM Check if virtual environment exists
if not exist "venv" (
    echo Creating virtual environment...
    python -m venv venv
)

REM Activate virtual environment
echo Activating virtual environment...
call venv\Scripts\activate.bat

REM Install requirements if needed
if not exist "venv\Lib\site-packages\fastapi" (
    echo Installing requirements...
    python setup.py
)

REM Start the server
echo Starting Face Recognition Server...
echo Server will be available at: http://localhost:8000
echo API docs will be at: http://localhost:8000/docs
echo ================================
echo Press Ctrl+C to stop the server
echo ================================

python main.py

pause

