@echo off
cd /d "%~dp0"
start "Typing Portal" http://127.0.0.1:4174/
if exist "C:\Users\ryuhy\Documents\TypingHero\tools\node\node.exe" (
  "C:\Users\ryuhy\Documents\TypingHero\tools\node\node.exe" server.js
) else (
  node server.js
)
