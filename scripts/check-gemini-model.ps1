$ErrorActionPreference = 'Stop'

function Read-DotEnvValue([string]$Path, [string]$Name) {
    if (-not (Test-Path $Path)) { return $null }
    $line = Get-Content $Path | Where-Object { $_ -match "^\s*$([regex]::Escape($Name))\s*=" } | Select-Object -First 1
    if (-not $line) { return $null }
    $value = ($line -replace "^\s*$([regex]::Escape($Name))\s*=", '').Trim()
    if ($value.Length -ge 2 -and (($value.StartsWith('"') -and $value.EndsWith('"')) -or ($value.StartsWith("'") -and $value.EndsWith("'")))) {
        $value = $value.Substring(1, $value.Length - 2)
    }
    return $value
}

$serverEnvPath = Join-Path $PSScriptRoot '..\server\.env'
$apiKey = if (-not [string]::IsNullOrWhiteSpace($env:GEMINI_API_KEY)) { $env:GEMINI_API_KEY } else { Read-DotEnvValue $serverEnvPath 'GEMINI_API_KEY' }
$model = if (-not [string]::IsNullOrWhiteSpace($env:GEMINI_MODEL)) { $env:GEMINI_MODEL } else { Read-DotEnvValue $serverEnvPath 'GEMINI_MODEL' }
if ([string]::IsNullOrWhiteSpace($model)) { $model = 'gemini-3.8-flash' }

if ([string]::IsNullOrWhiteSpace($apiKey) -or $apiKey -eq 'replace_with_your_gemini_api_key') {
    Write-Error 'GEMINI_API_KEY is missing. Add it to server/.env or set it in this PowerShell session. The key will not be printed.'
    exit 1
}

$encodedModel = [uri]::EscapeDataString($model)
$uri = "https://generativelanguage.googleapis.com/v1beta/models/$encodedModel"
$headers = @{ 'x-goog-api-key' = $apiKey }

try {
    $metadata = Invoke-RestMethod -Method Get -Uri $uri -Headers $headers -TimeoutSec 20
    $methods = @($metadata.supportedGenerationMethods)
    Write-Host "Model metadata retrieved: $($metadata.name)"
    Write-Host "Supported generation methods: $($methods -join ', ')"

    if ($methods -contains 'generateContent') {
        Write-Host 'PASS: this model exposes generateContent for the configured API key.' -ForegroundColor Green
        exit 0
    }

    Write-Error 'The model was found, but generateContent is not listed as a supported method for this model.'
    exit 2
}
catch {
    $statusCode = $null
    try { $statusCode = [int]$_.Exception.Response.StatusCode } catch { }

    if ($statusCode -eq 404) {
        Write-Error "Model '$model' was not found for this API endpoint. Check GEMINI_MODEL and the model availability for this API."
    }
    elseif ($statusCode -eq 403 -or $statusCode -eq 401) {
        Write-Error 'Gemini rejected authentication or project access. Check that the key is valid and the associated project has API access.'
    }
    elseif ($statusCode -eq 429) {
        Write-Error 'Gemini returned 429. Check API quota, rate limits and billing/project limits.'
    }
    elseif ($statusCode -eq 503) {
        Write-Error 'Gemini returned 503 while checking model metadata. This is a temporary provider availability/capacity response; retry later. It does not by itself prove the model name is invalid.'
    }
    else {
        Write-Error "Could not verify Gemini model metadata. HTTP status: $statusCode. Details: $($_.Exception.Message)"
    }
    exit 3
}
