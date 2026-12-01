# Package backend for copy to ECS-AIMATIX (D:\pcb-smart-employee\backend).
# Run from repo root on your laptop:
#   .\scripts\sync-backend-to-server.ps1
# Copy the created zip to the server and extract over D:\pcb-smart-employee\backend

$ErrorActionPreference = 'Stop'
$repoRoot = Split-Path $PSScriptRoot -Parent
$backend = Join-Path $repoRoot 'backend'
$outZip = Join-Path $repoRoot 'pcb-backend-sync.zip'

if (-not (Test-Path $backend)) {
  throw "Backend folder not found: $backend"
}

$staging = Join-Path $env:TEMP "pcb-backend-sync-$(Get-Date -Format 'yyyyMMddHHmmss')"
New-Item -ItemType Directory -Path $staging | Out-Null

$items = @(
  'package.json',
  'package-lock.json',
  'tsconfig.json',
  '.env.example',
  'src',
  'prisma'
)

foreach ($item in $items) {
  $src = Join-Path $backend $item
  if (Test-Path $src) {
    Copy-Item -Path $src -Destination (Join-Path $staging $item) -Recurse -Force
  }
}

if (Test-Path $outZip) {
  Remove-Item $outZip -Force
}

Compress-Archive -Path (Join-Path $staging '*') -DestinationPath $outZip
Remove-Item $staging -Recurse -Force

Write-Host "Created $outZip"
Write-Host "On server: stop API, extract zip to D:\pcb-smart-employee\backend, keep your .env, then:"
Write-Host "  cd D:\pcb-smart-employee\backend"
Write-Host "  npm install"
Write-Host "  npx prisma generate"
Write-Host "  npx prisma migrate deploy"
Write-Host "  npm run build"
Write-Host "  npm start"