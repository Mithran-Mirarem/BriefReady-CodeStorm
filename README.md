# BriefReady — CODE STORM

AI-assisted requirement discovery that converts vague client requests into an evidence-linked draft brief.

## Round 2 core workflow

1. Paste a client request.
2. Extract atomic requirements.
3. Classify each item as `CONFIRMED`, `UNCLEAR`, or `MISSING`.
4. Verify evidence quotations against the original text.
5. Generate client clarification questions and a deliverables checklist.
6. Review, edit, and copy the final brief.

## Repository layout

```text
client/                  React + Vite frontend (Dinesh)
server/                  Node.js + Express API (VP)
server/src/services/     AI analyzer (Jaiaditya) and brief validator (Charan)
docs/API_CONTRACT.md     Frozen integration contract
```

## Requirements

- Node.js 22 or later
- A Gemini Developer API key for live analysis

## Run locally

Terminal 1 — backend:

```bash
cd server
npm install
cp .env.example .env
# Add GEMINI_API_KEY to server/.env
npm run dev
```

Terminal 2 — frontend:

```bash
cd client
npm install
cp .env.example .env
# Set VITE_API_BASE_URL=http://localhost:5000
npm run dev
```

Open the Vite URL printed by the frontend (normally http://localhost:5173).

## Tests

```bash
cd server
npm test
cd ../client
npm test
npm run build
```

## Backend environment

- `GEMINI_API_KEY`: required secret; server-side only.
- `GEMINI_MODEL`: defaults to `gemini-3.8-flash`.
- `GEMINI_MAX_RETRIES`: defaults to `2`; transient provider 5xx/network retries are capped at two.
- `PORT`: defaults to `5000`.
- `CLIENT_ORIGIN`: comma-separated allowed frontend origins.
- `MAX_REQUEST_CHARS`: defaults to `12000`.

## Deploy

Backend: deploy the `server` directory to Render. Set the start command to `npm start` and configure `GEMINI_API_KEY`, `GEMINI_MODEL`, and `CLIENT_ORIGIN` as environment variables.

Frontend: deploy the `client` directory to Vercel and set `VITE_API_BASE_URL` to the public backend URL (without a trailing slash).

## Team contract

- VP Mithramoorthy: API, backend orchestration, request validation and deployment integration.
- V Jaiaditya: Gemini AI analyzer, prompts, structured extraction and provider reliability.
- S Dinesh: React frontend, UI state, edit/copy/checklist interactions.
- S Charan: exact-evidence validation, deterministic gap detection, clarification question enrichment and checklist rules.

See [docs/API_CONTRACT.md](docs/API_CONTRACT.md). Keep the five top-level response fields and three status values unchanged.

## One-command local verification (PowerShell)

From the project root, run `powershell -ExecutionPolicy Bypass -File .\scripts\verify-local.ps1`. The script installs missing dependencies, runs backend tests, runs frontend API tests and creates the Vite production build. It does not require a Gemini key for tests and does not perform live AI calls.

## Gemini 503 troubleshooting

See [docs/GEMINI_503_TROUBLESHOOTING.md](docs/GEMINI_503_TROUBLESHOOTING.md). A provider 503 is treated as temporary availability/capacity and retried up to two times with backoff; 429 quota/rate-limit responses and 404 model errors are surfaced separately. The helper `scripts/check-gemini-model.ps1` can check whether the configured model exposes `generateContent` for your key without printing the key.

## Current local verification snapshot

- Backend automated tests: 33 passed.
- Frontend API tests: 12 passed.
- Backend JavaScript syntax: passed.
- Frontend JavaScript/JSX syntax parse: 13 files, zero diagnostics.

A live Gemini request, Express runtime startup, Vite production build and hosted deployment still need to be verified on the team's network-enabled machine with dependencies and secrets configured. See [docs/ROUND2_DEVELOPMENT_STATUS.md](docs/ROUND2_DEVELOPMENT_STATUS.md).
