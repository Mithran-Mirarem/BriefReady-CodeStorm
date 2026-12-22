$ErrorActionPreference = 'Stop'
$projectRoot = Split-Path -Parent $PSScriptRoot

Write-Host '=== BriefReady local verification ===' -ForegroundColor Cyan

Push-Location (Join-Path $projectRoot 'server')
try {
    if (-not (Test-Path 'node_modules')) {
        Write-Host 'Installing backend dependencies...'
        npm install --no-audit --no-fund
        if ($LASTEXITCODE -ne 0) { throw 'Backend dependency installation failed.' }
    }
    Write-Host 'Running backend tests...'
    npm test
    if ($LASTEXITCODE -ne 0) { throw 'Backend tests failed.' }
}
finally {
    Pop-Location
}

Push-Location (Join-Path $projectRoot 'client')
try {
    if (-not (Test-Path 'node_modules')) {
        Write-Host 'Installing frontend dependencies from package-lock.json...'
        npm ci --no-audit --no-fund
        if ($LASTEXITCODE -ne 0) { throw 'Frontend dependency installation failed.' }
    }
    Write-Host 'Running frontend API tests...'
    npm test
    if ($LASTEXITCODE -ne 0) { throw 'Frontend tests failed.' }
    Write-Host 'Creating Vite production build...'
    npm run build
    if ($LASTEXITCODE -ne 0) { throw 'Frontend production build failed.' }
}
finally {
    Pop-Location
}

Write-Host 'PASS: backend tests, frontend tests and frontend production build completed.' -ForegroundColor Green
Write-Host 'Note: this script does not call Gemini or deploy the application. Configure server/.env for live AI testing.'
