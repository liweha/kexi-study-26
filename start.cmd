@echo off
cd /d "%~dp0"
node build.js || goto end
node --test test.js || goto end
start "" http://127.0.0.1:8787
node local.js
:end
pause
