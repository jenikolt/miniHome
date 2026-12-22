param([switch]$Dev)
$ErrorActionPreference = 'Stop'
$Root = Split-Path -Parent $MyInvocation.MyCommand.Path
$Esbuild = 'D:\repos\ai_game_1\node_modules\@esbuild\win32-x64\esbuild.exe'
$ThreePath = 'D:\repos\designpile\node_modules'
if (-not (Test-Path $Esbuild)) { throw 'Не найден esbuild.exe. Укажите путь в build.ps1.' }
New-Item -ItemType Directory -Force -Path (Join-Path $Root 'dist') | Out-Null
$env:NODE_PATH = $ThreePath
$ArgsList = @(
  (Join-Path $Root 'src/main.js'),
  '--bundle', '--format=iife', '--platform=browser',
  '--target=chrome100,firefox100,safari15.4',
  ('--outfile=' + (Join-Path $Root 'dist/bundle.js')),
  '--legal-comments=none', '--log-level=info'
)
if (-not $Dev) { $ArgsList += '--minify' }
& $Esbuild @ArgsList
if ($LASTEXITCODE -ne 0) { throw ('esbuild завершился с кодом ' + $LASTEXITCODE) }
& node (Join-Path $Root 'build.mjs')
if ($LASTEXITCODE -ne 0) { throw ('Сборка HTML завершилась с кодом ' + $LASTEXITCODE) }