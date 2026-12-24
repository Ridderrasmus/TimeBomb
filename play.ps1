# Hosts Time Bomb on this computer so phones on the same Wi-Fi can join.
param(
    [int]$Port = 6011,
    [switch]$NoBrowser
)

$ErrorActionPreference = 'Stop'
$frontend = Join-Path $PSScriptRoot 'frontend'
$server = Join-Path $PSScriptRoot 'TimeBomb.Server'
$url = "http://localhost:$Port"

foreach ($tool in 'node', 'npm', 'dotnet') {
    if (-not (Get-Command $tool -ErrorAction SilentlyContinue)) {
        throw "$tool is not installed. See Prerequisites in README.md."
    }
}

Push-Location $frontend
try {
    if (-not (Test-Path 'node_modules')) {
        Write-Host 'Installing packages (first time only)...'
        npm ci --no-fund --no-audit
        if ($LASTEXITCODE -ne 0) { throw 'Installing packages failed.' }
    }

    Write-Host 'Building the game...'
    npm run build -- --logLevel error
    if ($LASTEXITCODE -ne 0) { throw 'Building the game failed.' }
}
finally {
    Pop-Location
}

if (-not $NoBrowser) {
    # Open the big screen as soon as the server answers.
    $null = Start-Job -ArgumentList $url -ScriptBlock {
        param($url)
        foreach ($attempt in 1..120) {
            try {
                $null = Invoke-WebRequest $url -UseBasicParsing -TimeoutSec 2
                Start-Process $url
                return
            }
            catch { Start-Sleep -Milliseconds 500 }
        }
    }
}

Write-Host ''
Write-Host "Time Bomb is starting at $url"
Write-Host 'If Windows asks about network access, allow it on private networks so phones can join.'
Write-Host 'Keep this window open while you play. Press Ctrl+C to stop.'
Write-Host ''

dotnet run --project $server -c Release --no-launch-profile -- `
    --urls "http://0.0.0.0:$Port" --webroot (Join-Path $frontend 'dist')
