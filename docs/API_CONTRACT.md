# BriefReady API Contract — Round 2

This contract is shared by all CODE STORM modules. Do not rename fields or status values without agreement from all four members.

## Endpoint

`POST /api/analyze`

Request:

```json
{ "requestText": "Original client request" }
```

Success response (HTTP 200):

```json
{
  "originalRequest": "Original client request",
  "summary": "Concise summary based only on the request.",
  "requirements": [
    {
      "id": "R1",
      "title": "Online ordering",
      "status": "CONFIRMED",
      "evidence": "online orders",
      "reason": "The client explicitly requested online orders."
    }
  ],
  "clientQuestions": [
    {
      "id": "Q1",
      "question": "Which payment methods should customers be able to use?",
      "relatedRequirementIds": ["R1"]
    }
  ],
  "deliverables": [
    { "id": "D1", "title": "Online ordering functionality", "done": false }
  ]
}
```

The top-level response must contain exactly these five fields: `originalRequest`, `summary`, `requirements`, `clientQuestions`, `deliverables`.

Allowed requirement statuses: `CONFIRMED`, `UNCLEAR`, `MISSING`.

Evidence rules:
- CONFIRMED and UNCLEAR require an exact, contiguous quote from `originalRequest`.
- MISSING uses `evidence: null` in the API response. The frontend converts null to an empty display value.
- The validator demotes an item to MISSING if the model's quote cannot be verified in the original request; UNCLEAR is reserved for exact, quoted ambiguous wording.
- The server owns `originalRequest`; the model must not author or rewrite it.

## Function ownership and signatures

- VP (backend): `POST /api/analyze`, `GET /health`, error handling, CORS, request validation and orchestration.
- Jaiaditya (AI): `analyzeWithAI(requestText)` in `server/src/services/aiAnalyzer.js`. Returns `{ summary, requirements, clientQuestions, deliverables }`.
- Charan (validation): `validateAndEnrichBrief(requestText, aiResult)` in `server/src/services/briefValidator.js`. Returns the five-field frontend response.
- Dinesh (frontend): call `analyzeRequest(requestText)` and render the five-field response.

## Errors

Error responses use:

```json
{ "error": "Human-readable message", "code": "MACHINE_READABLE_CODE" }
```

Suggested codes: `VALIDATION_ERROR`, `REQUEST_TOO_LONG`, `AI_NOT_CONFIGURED`, `AI_RATE_LIMITED`, `AI_TIMEOUT`, `AI_PROVIDER_ERROR`, `INVALID_AI_ANALYSIS`, `RATE_LIMITED`.

No module may return mock analysis in production. Tests may inject fake dependencies.

## Gemini provider resilience

- The key is sent using the `x-goog-api-key` header and must never be placed in a URL or frontend variable.
- HTTP 500/502/503/504 and transient network failures are retried at most twice with exponential backoff (1s, then 2s by default). A provider `Retry-After` header is respected up to 5s.
- HTTP 429 is surfaced as `AI_RATE_LIMITED`; it is not retried automatically because the account may be at quota.
- HTTP 404 is surfaced as `AI_MODEL_UNAVAILABLE`; check `GEMINI_MODEL`.
- After retries are exhausted, a 503 is returned as `AI_PROVIDER_UNAVAILABLE`.
