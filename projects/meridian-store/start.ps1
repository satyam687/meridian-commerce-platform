param(
  [ValidateSet("python", "gateway")]
  [string]$Mode = "python"
)

$Root = Split-Path -Parent $MyInvocation.MyCommand.Path
Set-Location $Root

if ($Mode -eq "python") {
  Write-Host "Starting Meridian Python origin server at http://127.0.0.1:8000 ..." -ForegroundColor Cyan
  python backend/server.py
} else {
  Write-Host "Starting Python origin (:8000) and Node.js API Gateway (:3000) ..." -ForegroundColor Cyan
  $origin = Start-Process -FilePath "python" -ArgumentList "backend/server.py" -WorkingDirectory $Root -PassThru
  Start-Sleep -Seconds 1
  try {
    node gateway/server.js
  } finally {
    if ($origin -and !$origin.HasExited) {
      Stop-Process -Id $origin.Id -Force
    }
  }
}
