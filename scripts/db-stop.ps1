$ErrorActionPreference = "Stop"
$root = Split-Path -Parent $PSScriptRoot
$bin = Join-Path $root ".runtime\pgsql\bin"
$data = Join-Path $root ".runtime\pgdata"

if (-not (Test-Path (Join-Path $bin "pg_ctl.exe"))) { throw "PostgreSQL portable tidak ditemukan." }
& (Join-Path $bin "pg_ctl.exe") -D $data stop -m fast
