$ErrorActionPreference = "Stop"
$port = 4174
$root = Split-Path -Parent $PSScriptRoot
if (Get-NetTCPConnection -State Listen -LocalPort $port -ErrorAction SilentlyContinue) { exit 0 }
$node = "C:\Program Files\nodejs\node.exe"
$next = Join-Path $root "node_modules\next\dist\bin\next"
$stdout = Join-Path $root "vistrium-local.stdout.log"
$stderr = Join-Path $root "vistrium-local.stderr.log"
Start-Process -FilePath $node -ArgumentList @($next, "dev", "--hostname", "127.0.0.1", "--port", $port) -WorkingDirectory $root -WindowStyle Hidden -RedirectStandardOutput $stdout -RedirectStandardError $stderr
