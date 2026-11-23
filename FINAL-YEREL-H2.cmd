@echo off
cd /d "%~dp0"
node tools\run-final.mjs --local
if errorlevel 1 pause
