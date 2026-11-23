@echo off
cd /d "%~dp0"
node tools\run-final.mjs
if errorlevel 1 pause
