$root = Split-Path -Parent $PSScriptRoot
$bin = Join-Path $root ".runtime\pgsql\bin"
$data = Join-Path $root ".runtime\pgdata"
if (-not (Test-Path (Join-Path $bin "pg_ctl.exe"))) { Write-Host "PostgreSQL portable tidak ditemukan."; exit 1 }
& (Join-Path $bin "pg_ctl.exe") -D $data status
