@echo off
cd /d "%~dp0"
where py >nul 2>nul
if errorlevel 1 (python servidor.py) else (py servidor.py)
pause
