@echo off
cd /d "%~dp0"
echo Menjalankan server PetWorld + database SQLite...
start "PetWorld Server" cmd /k python server.py
timeout /t 2 /nobreak >nul
start "" ttp://127.h0.0.1:8000/

