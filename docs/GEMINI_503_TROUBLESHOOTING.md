# Gemini 503 troubleshooting

## What a 503 means

A Gemini HTTP 503 generally indicates temporary provider unavailability/capacity. It is different from HTTP 429, which indicates rate limiting or quota exhaustion. A 503 response alone does not prove that the API key or model name is invalid.

## 1. Confirm the key is present without printing it

In PowerShell, from the `server` directory:

```powershell
if ([string]::IsNullOrWhiteSpace($env:GEMINI_API_KEY)) {
  Write-Host 'GEMINI_API_KEY is missing from this PowerShell session.'
} else {
  Write-Host 'GEMINI_API_KEY is set.'
}
```

For normal local development, the server reads `server/.env` through Node's `--env-file-if-exists` option. Do not commit or share that file.

## 2. Verify model metadata independently

The repository includes a script that calls the model metadata endpoint with the API key in the `x-goog-api-key` header. It reads `GEMINI_API_KEY` from the current PowerShell environment first, then falls back to `server/.env`. It never prints the key. Run it from the project root:

```powershell
.\scripts\check-gemini-model.ps1
```

Interpret the results:

- `generateContent` listed: the model is discoverable and supports the content-generation method for this key.
- HTTP 404: the model identifier is unavailable/incorrect for that API endpoint or project.
- HTTP 401/403: check key validity, project association and API access.
- HTTP 429: check quota/rate limits.
- HTTP 503: temporary provider availability; retry later and inspect the provider status if it persists.

## 3. Retry behavior in BriefReady

`server/src/services/aiAnalyzer.js` retries transient HTTP 500, 502, 503 and 504 responses and transient network failures up to two times (three total attempts). The default delays are one second and two seconds. A provider `Retry-After` header is honored up to five seconds.

The retry count is capped at two even if a higher environment value is supplied. HTTP 429 is not automatically retried because repeated requests can worsen quota/rate-limit problems.

## 4. Run the checks

```powershell
cd server
npm test
npm run dev
```

In another terminal:

```powershell
Invoke-RestMethod http://localhost:5000/health
```

Then test a real request through the frontend or `POST /api/analyze`. A metadata check is not a substitute for a real generation request; it only confirms that the configured key can retrieve model metadata and that `generateContent` is listed.

## 5. Keep secrets private

- Never paste `GEMINI_API_KEY` into the team chat or a GitHub issue/PR.
- Never place the key in `VITE_*`, React source, a URL, screenshots or logs.
- Configure the key as a private environment variable on Render for deployment.
