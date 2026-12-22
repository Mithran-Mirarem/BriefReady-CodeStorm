# CODE STORM — BriefReady Integration Guide

## Frozen application contract

- Endpoint: `POST /api/analyze`
- Request: `{ "requestText": "Original client request" }`
- Top-level response fields, in order: `originalRequest`, `summary`, `requirements`, `clientQuestions`, `deliverables`.
- Requirement status values: `CONFIRMED`, `UNCLEAR`, `MISSING`.
- `CONFIRMED` and `UNCLEAR` evidence must be an exact contiguous quote from the original request. `MISSING` evidence is `null`.

Do not rename fields or statuses without agreement from all four members.

## Equal work ownership

### VP Mithramoorthy — Backend/API orchestration

Owns `server/src/app.js`, `server/src/server.js`, `server/src/routes/`, `server/src/controllers/`, `server/src/middleware/`, deployment configuration, integration and final release.

### V Jaiaditya — AI requirement intelligence

Owns `server/src/services/aiAnalyzer.js` and `server/tests/aiAnalyzer.test.js`. Required public function: `analyzeWithAI(requestText)`. It returns `{ summary, requirements, clientQuestions, deliverables }`; it never authors `originalRequest`. It owns Gemini prompts, extraction/classification quality, provider retries and structured output.

### S Charan — Evidence validation and deterministic requirement rules

Owns `server/src/services/briefValidator.js`, `evidenceValidator.js`, `requirementRules.js`, `gapDetector.js`, `questionGenerator.js`, `checklistGenerator.js`, and related tests. Required function: `validateAndEnrichBrief(requestText, aiResult)`. It verifies exact evidence, adds only relevant project-specific gaps, ensures unresolved items have questions, and completes the deliverables checklist.

### S Dinesh — Frontend and UX

Owns `client/`. It sends `{ requestText }` to `POST /api/analyze`, displays the five-field response, and implements editing, checklist state and copy/export. The frontend must not make a second independent AI analysis.

## Local setup — Windows PowerShell

Terminal 1 — backend:

```powershell
cd server
npm install
Copy-Item .env.example .env
# Add GEMINI_API_KEY privately to .env
npm run dev
```

Terminal 2 — frontend:

```powershell
cd client
npm install
Copy-Item .env.example .env
# VITE_API_BASE_URL=http://localhost:5000
npm run dev
```

## Verification

```powershell
cd server
npm test
cd ../client
npm test
npm run build
```

The frontend's browser timeout is 100 seconds to accommodate the backend's bounded Gemini retries and provider response time.

## Gemini resilience and secrets

- The server uses `GEMINI_API_KEY` from the server environment only. Never use `VITE_` for secrets and never commit `.env`.
- The model defaults to `gemini-3.8-flash`, configurable with `GEMINI_MODEL`.
- The analyzer retries transient provider 5xx/network failures at most twice using exponential backoff.
- 429 quota/rate-limit errors are returned distinctly; 404 indicates a model/configuration issue.

## Git collaboration

- Keep one shared repository and a working `main` branch.
- Each member works in their assigned module and branch.
- Pull the latest shared branch before starting.
- Open a PR with changed files, test commands/results and remaining work.
- Never commit `.env`, API keys, `node_modules` or build output.
