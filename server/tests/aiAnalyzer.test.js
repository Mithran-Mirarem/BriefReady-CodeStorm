import test from 'node:test';
import assert from 'node:assert/strict';
import { analyzeWithAI, AIAnalyzerError, AI_RESPONSE_JSON_SCHEMA } from '../src/services/aiAnalyzer.js';

function geminiResponse(analysis, status = 200, headers = {}) {
  return {
    ok: status >= 200 && status < 300,
    status,
    headers: { get: (name) => headers[name.toLowerCase()] ?? null },
    async json() {
      return {
        candidates: [{ content: { parts: [{ text: JSON.stringify(analysis) }] }, finishReason: 'STOP' }]
      };
    }
  };
}

const validAnalysis = {
  summary: 'Bakery website with a menu and online ordering.',
  requirements: [
    { id: 'R1', title: 'Bakery website', status: 'CONFIRMED', evidence: 'website for my bakery', reason: 'The client explicitly requests a bakery website.' },
    { id: 'R2', title: 'Online ordering', status: 'CONFIRMED', evidence: 'online orders', reason: 'The client explicitly requests online ordering.' },
    { id: 'R3', title: 'Payment method', status: 'MISSING', evidence: null, reason: 'The payment method is not specified.' }
  ],
  clientQuestions: [{ id: 'Q1', question: 'Which payment methods should customers use?', relatedRequirementIds: ['R3'] }],
  deliverables: [{ id: 'D1', title: 'Bakery website and online ordering', done: false }]
};

const baseRequest = 'I need a modern website for my bakery with a menu and online orders. Keep it simple. Need it ASAP.';

test('sends Gemini key in header, not URL, and uses structured JSON schema', async () => {
  let captured;
  const result = await analyzeWithAI(baseRequest, {
    apiKey: 'test-secret',
    fetchImpl: async (url, options) => {
      captured = { url, options, body: JSON.parse(options.body) };
      return geminiResponse(validAnalysis);
    }
  });
  assert.equal(captured.url.includes('test-secret'), false);
  assert.equal(captured.options.headers['x-goog-api-key'], 'test-secret');
  assert.equal(captured.body.generationConfig.responseMimeType, 'application/json');
  assert.ok(captured.body.generationConfig.responseJsonSchema.properties.requirements);
  assert.deepEqual(result.requirements.map((item) => item.status), ['CONFIRMED', 'CONFIRMED', 'MISSING']);
  assert.equal(result.deliverables[0].done, false);
});

test('does not require an external API key when fetch and key are injected for tests', async () => {
  const result = await analyzeWithAI('Build a bakery website.', {
    apiKey: 'test-key', fetchImpl: async () => geminiResponse(validAnalysis)
  });
  assert.equal(result.summary, validAnalysis.summary);
});

test('throws AI_NOT_CONFIGURED when backend key is absent', async () => {
  await assert.rejects(
    analyzeWithAI('Build a website.', { apiKey: '', fetchImpl: async () => { throw new Error('must not run'); } }),
    (error) => error instanceof AIAnalyzerError && error.code === 'AI_NOT_CONFIGURED' && error.status === 503
  );
});

test('throws AI_INVALID_REQUEST for empty input', async () => {
  await assert.rejects(
    analyzeWithAI('  ', { apiKey: 'test-key' }),
    (error) => error.code === 'AI_INVALID_REQUEST' && error.status === 400
  );
});

test('retries HTTP 503 with exponential backoff and succeeds on a later attempt', async () => {
  let calls = 0;
  const delays = [];
  const result = await analyzeWithAI(baseRequest, {
    apiKey: 'test-key',
    retryDelayMs: 1000,
    sleepImpl: async (delay) => delays.push(delay),
    fetchImpl: async () => {
      calls += 1;
      if (calls < 3) return geminiResponse({}, 503);
      return geminiResponse(validAnalysis);
    }
  });
  assert.equal(calls, 3);
  assert.deepEqual(delays, [1000, 2000]);
  assert.equal(result.requirements.length, 3);
});

test('caps retries at two even if caller asks for more', async () => {
  let calls = 0;
  await assert.rejects(
    analyzeWithAI(baseRequest, {
      apiKey: 'test-key', maxRetries: 8, retryDelayMs: 0, sleepImpl: async () => {},
      fetchImpl: async () => { calls += 1; return geminiResponse({}, 503); }
    }),
    (error) => error.code === 'AI_PROVIDER_UNAVAILABLE' && error.status === 503
  );
  assert.equal(calls, 3);
});

test('returns AI_PROVIDER_UNAVAILABLE after the maximum retry count', async () => {
  let calls = 0;
  await assert.rejects(
    analyzeWithAI(baseRequest, {
      apiKey: 'test-key', retryDelayMs: 0, sleepImpl: async () => {},
      fetchImpl: async () => { calls += 1; return geminiResponse({}, 503); }
    }),
    (error) => error.code === 'AI_PROVIDER_UNAVAILABLE' && error.status === 503
  );
  assert.equal(calls, 3);
});

test('uses Retry-After header when provided', async () => {
  let calls = 0;
  const delays = [];
  await analyzeWithAI(baseRequest, {
    apiKey: 'test-key', sleepImpl: async (delay) => delays.push(delay),
    fetchImpl: async () => {
      calls += 1;
      return calls === 1 ? geminiResponse({}, 503, { 'retry-after': '2' }) : geminiResponse(validAnalysis);
    }
  });
  assert.deepEqual(delays, [2000]);
});

test('maps HTTP 429 to AI_RATE_LIMITED without retrying', async () => {
  let calls = 0;
  await assert.rejects(
    analyzeWithAI(baseRequest, {
      apiKey: 'test-key', fetchImpl: async () => { calls += 1; return geminiResponse({}, 429); }
    }),
    (error) => error.code === 'AI_RATE_LIMITED' && error.status === 429
  );
  assert.equal(calls, 1);
});

test('maps an unknown model response to AI_MODEL_UNAVAILABLE', async () => {
  await assert.rejects(
    analyzeWithAI(baseRequest, { apiKey: 'test-key', fetchImpl: async () => geminiResponse({}, 404) }),
    (error) => error.code === 'AI_MODEL_UNAVAILABLE'
  );
});

test('maps network failures to AI_PROVIDER_ERROR after retry attempts', async () => {
  let calls = 0;
  await assert.rejects(
    analyzeWithAI(baseRequest, {
      apiKey: 'test-key', retryDelayMs: 0, sleepImpl: async () => {},
      fetchImpl: async () => { calls += 1; throw new Error('offline'); }
    }),
    (error) => error.code === 'AI_PROVIDER_ERROR' && error.status === 502
  );
  assert.equal(calls, 3);
});

test('maps timeout aborts to AI_TIMEOUT', async () => {
  await assert.rejects(
    analyzeWithAI('Build a website.', {
      apiKey: 'test-key', timeoutMs: 5,
      fetchImpl: (_url, { signal }) => new Promise((resolve, reject) => {
        signal.addEventListener('abort', () => {
          const error = new Error('aborted');
          error.name = 'AbortError';
          reject(error);
        }, { once: true });
      })
    }),
    (error) => error.code === 'AI_TIMEOUT' && error.status === 504
  );
});

test('rejects malformed JSON and missing analysis arrays', async () => {
  await assert.rejects(
    analyzeWithAI('Build a website.', {
      apiKey: 'test-key', fetchImpl: async () => ({
        ok: true, status: 200,
        async json() { return { candidates: [{ content: { parts: [{ text: 'not json' }] } }] }; }
      })
    }),
    (error) => error.code === 'AI_INVALID_JSON'
  );
  await assert.rejects(
    analyzeWithAI('Build a website.', {
      apiKey: 'test-key', fetchImpl: async () => geminiResponse({ summary: 'Website', requirements: [] })
    }),
    (error) => error.code === 'AI_INVALID_JSON'
  );
});

test('filters invalid related requirement IDs and forces every new deliverable to undone', async () => {
  const result = await analyzeWithAI(baseRequest, {
    apiKey: 'test-key',
    fetchImpl: async () => geminiResponse({
      ...validAnalysis,
      clientQuestions: [{ id: 'Q1', question: 'Clarify payment', relatedRequirementIds: ['R3', 'BAD'] }],
      deliverables: [{ id: 'D1', title: 'Payment specification', done: true }]
    })
  });
  assert.deepEqual(result.clientQuestions[0].relatedRequirementIds, ['R3']);
  assert.equal(result.deliverables[0].done, false);
});

test('exports the model response schema for inspection', () => {
  assert.equal(AI_RESPONSE_JSON_SCHEMA.type, 'object');
  assert.ok(AI_RESPONSE_JSON_SCHEMA.properties.requirements);
});
