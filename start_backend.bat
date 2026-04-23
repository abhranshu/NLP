@echo off
echo ======================================================
echo    GrievanceAI — Starting Backend Server
echo ======================================================
echo.

cd /d "%~dp0backend"

echo [1/2] Checking if uvicorn is installed...
python -c "import uvicorn" 2>nul
if %errorlevel% neq 0 (
    echo Installing dependencies...
    pip install -r requirements.txt
    python -m spacy download en_core_web_md
)

echo.
echo [2/2] Starting FastAPI backend on http://localhost:8000
echo       Swagger docs: http://localhost:8000/docs
echo       Press Ctrl+C to stop
echo.
python -m uvicorn main:app --reload --host 0.0.0.0 --port 8000
