# Starts the portable PostgreSQL instance used for local development.
$ErrorActionPreference = "Stop"
$root = Split-Path -Parent $PSScriptRoot
$bin = Join-Path $root ".runtime\pgsql\bin"
$data = Join-Path $root ".runtime\pgdata"
$log = Join-Path $root ".runtime\postgres.log"
$port = 55432

if (-not (Test-Path (Join-Path $bin "pg_ctl.exe"))) {
  throw "PostgreSQL portable belum tersedia di .runtime\pgsql. Jalankan langkah instalasi pada README."
}

if (-not (Test-Path (Join-Path $data "PG_VERSION"))) {
  Write-Host "Menginisialisasi cluster PostgreSQL..."
  & (Join-Path $bin "initdb.exe") -D $data -U postgres -A trust --encoding=UTF8 --locale=C | Out-Null
  if ($LASTEXITCODE -ne 0) { throw "initdb gagal." }
}

$status = & (Join-Path $bin "pg_ctl.exe") -D $data status 2>$null
if ($LASTEXITCODE -eq 0) {
  Write-Host "PostgreSQL sudah berjalan di port $port."
} else {
  & (Join-Path $bin "pg_ctl.exe") -D $data -l $log -o "-p $port -h 127.0.0.1" start | Out-Null
  if ($LASTEXITCODE -ne 0) { throw "Gagal menjalankan PostgreSQL. Lihat $log" }
  Write-Host "PostgreSQL berjalan di 127.0.0.1:$port"
}

$env:PGPASSWORD = ""
$exists = & (Join-Path $bin "psql.exe") -h 127.0.0.1 -p $port -U postgres -tAc "SELECT 1 FROM pg_database WHERE datname='bali_pondok_spa'"
if ($exists -ne "1") {
  & (Join-Path $bin "createdb.exe") -h 127.0.0.1 -p $port -U postgres bali_pondok_spa
  Write-Host "Database bali_pondok_spa dibuat."
} else {
  Write-Host "Database bali_pondok_spa sudah ada."
}
