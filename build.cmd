@echo off
setlocal
set "ROOT=%~dp0"
set "NODE_PATH=D:\repos\designpile\node_modules"
set "ESBUILD=D:\repos\ai_game_1\node_modules\@esbuild\win32-x64\esbuild.exe"
if not exist "%ESBUILD%" (
  echo esbuild not found: %ESBUILD%
  echo Edit build.cmd or run the manual bundle command from README.
  exit /b 1
)
if not exist "%ROOT%dist" mkdir "%ROOT%dist"
"%ESBUILD%" "%ROOT%src\main.js" --bundle --format=iife --platform=browser --target=chrome100,firefox100,safari15.4 --outfile="%ROOT%dist\bundle.js" --legal-comments=none --minify --log-level=info
if errorlevel 1 exit /b %errorlevel%
node "%ROOT%build.mjs"
if errorlevel 1 exit /b %errorlevel%
endlocal
