import test from 'node:test';
import assert from 'node:assert/strict';
import {
  analyzeRequest,
  validateAnalysisResponse,
  getApiBaseUrl,
  ApiError,
} from './api.js';
import { formatBriefForCopy, copyTextToClipboard } from '../utils/briefFormatter.js';

function mockJsonResponse(body, { status = 200, statusText = 'OK' } = {}) {
  return {
    ok: status >= 200 && status < 300,
    status,
    statusText,
    async text() {
      return typeof body === 'string' ? body : JSON.stringify(body);
    },
  };
}

test('getApiBaseUrl strips trailing slashes and whitespace', () => {
  assert.equal(getApiBaseUrl('http://localhost:5000///'), 'http://localhost:5000');
  assert.equal(getApiBaseUrl('  https://api.example.com/  '), 'https://api.example.com');
  assert.equal(getApiBaseUrl(''), '');
});

test('1. Bakery website request parses full structured response', async () => {
  const payload = {
    originalRequest:
      'We run a local bakery called Sweet Crust and need a modern website before Diwali with cake browsing, pickup orders, and maybe online payments.',
    summary: 'Website for Sweet Crust bakery with catalog, pickup ordering, and optional payment flow.',
    requirements: [
      {
        id: 'R1',
        title: 'Product catalog for cakes and pastries',
        status: 'CONFIRMED',
        evidence: 'browse cakes and pastries',
        reason: 'Explicitly requested browsing capability for bakery items.',
      },
      {
        id: 'R2',
        title: 'Online payment integration',
        status: 'UNCLEAR',
        evidence: 'maybe online payments',
        reason: 'Client has not decided whether payments are required for launch.',
      },
      {
        id: 'R3',
        title: 'Hosting domain and SSL setup',
        status: 'MISSING',
        evidence: '',
        reason: 'No mention of domain ownership or hosting preferences.',
      },
    ],
    clientQuestions: [
      {
        id: 'Q1',
        question: 'Should online payments be included in phase 1 or deferred after launch?',
        relatedRequirementIds: ['R2'],
      },
    ],
    deliverables: [
      { id: 'D1', title: 'Responsive bakery storefront UI', done: false },
      { id: 'D2', title: 'Pickup order request flow', done: false },
    ],
  };

  let capturedUrl = '';
  let capturedInit = null;
  const result = await analyzeRequest(payload.originalRequest, {
    baseUrl: 'http://localhost:5000/',
    fetchImpl: async (url, init) => {
      capturedUrl = url;
      capturedInit = init;
      return mockJsonResponse(payload);
    },
  });

  assert.equal(capturedUrl, 'http://localhost:5000/api/analyze');
  assert.equal(capturedInit.method, 'POST');
  assert.deepEqual(JSON.parse(capturedInit.body), { requestText: payload.originalRequest });
  assert.equal(result.requirements.length, 3);
  assert.equal(result.requirements[0].status, 'CONFIRMED');
  assert.equal(result.requirements[1].status, 'UNCLEAR');
  assert.equal(result.requirements[2].status, 'MISSING');
  assert.equal(result.clientQuestions[0].relatedRequirementIds[0], 'R2');
  assert.equal(result.deliverables.length, 2);
});

test('2. Highly vague business application request preserves UNCLEAR and MISSING classifications', async () => {
  const requestText = 'I need an app for my growing business. Fast and modern.';
  const payload = {
    originalRequest: requestText,
    summary: 'Highly underspecified business application request needing discovery.',
    requirements: [
      {
        id: 'R1',
        title: 'Core application workflows',
        status: 'UNCLEAR',
        evidence: 'an app for my growing business',
        reason: 'No concrete features or target users are specified.',
      },
      {
        id: 'R2',
        title: 'Platform target (web, iOS, Android)',
        status: 'MISSING',
        evidence: '',
        reason: 'Platform choice is omitted.',
      },
    ],
    clientQuestions: [
      { id: 'Q1', question: 'What core problem should the app solve first?', relatedRequirementIds: ['R1'] },
      { id: 'Q2', question: 'Do you need web, mobile, or both?', relatedRequirementIds: ['R2'] },
    ],
    deliverables: [{ id: 'D1', title: 'Discovery scope document', done: false }],
  };

  const result = await analyzeRequest(requestText, {
    baseUrl: 'http://localhost:5000',
    fetchImpl: async () => mockJsonResponse(payload),
  });

  assert.equal(result.requirements.filter((r) => r.status === 'CONFIRMED').length, 0);
  assert.equal(result.requirements.filter((r) => r.status === 'UNCLEAR').length, 1);
  assert.equal(result.requirements.filter((r) => r.status === 'MISSING').length, 1);
});

test('3. Clearly specified portfolio website request parses all CONFIRMED requirements', async () => {
  const requestText = 'Build a responsive portfolio with Home, Work (6 case studies), About, and Contact form.';
  const payload = {
    originalRequest: requestText,
    summary: 'Well-defined personal portfolio site.',
    requirements: [
      {
        id: 'R1',
        title: 'Four core pages',
        status: 'CONFIRMED',
        evidence: 'Home, Work (6 case studies), About, and Contact form',
        reason: 'Navigation and page scope are clearly defined.',
      },
    ],
    clientQuestions: [],
    deliverables: [{ id: 'D1', title: 'Portfolio site build', done: false }],
  };

  const result = await analyzeRequest(requestText, {
    baseUrl: '',
    fetchImpl: async () => mockJsonResponse(payload),
  });

  assert.equal(result.requirements.every((r) => r.status === 'CONFIRMED'), true);
  assert.deepEqual(result.clientQuestions, []);
});

test('4. Empty input throws VALIDATION_ERROR without calling fetch', async () => {
  let called = false;
  await assert.rejects(
    () =>
      analyzeRequest('   \n\t  ', {
        fetchImpl: async () => {
          called = true;
          return mockJsonResponse({});
        },
      }),
    (err) => err instanceof ApiError && err.code === 'VALIDATION_ERROR'
  );
  assert.equal(called, false);
});

test('5. Backend connection failure throws NETWORK_ERROR', async () => {
  await assert.rejects(
    () =>
      analyzeRequest('Build a website', {
        baseUrl: 'http://localhost:5000',
        fetchImpl: async () => {
          throw new TypeError('Failed to fetch');
        },
      }),
    (err) => err instanceof ApiError && err.code === 'NETWORK_ERROR'
  );
});

test('5b. HTTP 500 error surfaces backend error message', async () => {
  await assert.rejects(
    () =>
      analyzeRequest('Build a website', {
        baseUrl: 'http://localhost:5000',
        fetchImpl: async () =>
          mockJsonResponse({ error: 'Upstream AI provider unavailable' }, { status: 500 }),
      }),
    (err) =>
      err instanceof ApiError &&
      err.code === 'HTTP_ERROR' &&
      err.status === 500 &&
      err.message.includes('Upstream AI provider unavailable')
  );
});

test('6. Invalid JSON response throws INVALID_JSON', async () => {
  await assert.rejects(
    () =>
      analyzeRequest('Build a website', {
        fetchImpl: async () => mockJsonResponse('<html>502 Bad Gateway</html>', { status: 200 }),
      }),
    (err) => err instanceof ApiError && err.code === 'INVALID_JSON'
  );
});

test('6b. Unexpected backend schema and invalid status throw INVALID_RESPONSE', () => {
  assert.throws(
    () => validateAnalysisResponse({ unexpected: true }),
    (err) => err instanceof ApiError && err.code === 'INVALID_RESPONSE'
  );

  assert.throws(
    () =>
      validateAnalysisResponse({
        originalRequest: 'test',
        summary: 'test',
        requirements: [{ id: 'R1', title: 'X', status: 'UNKNOWN', evidence: '', reason: '' }],
      }),
    (err) => err instanceof ApiError && err.code === 'INVALID_RESPONSE'
  );
});

test('7. Empty requirement, question, and deliverable arrays succeed cleanly', async () => {
  const result = await analyzeRequest('Hello', {
    fetchImpl: async () =>
      mockJsonResponse({
        originalRequest: 'Hello',
        summary: 'Insufficient detail.',
        requirements: [],
        clientQuestions: [],
        deliverables: [],
      }),
  });

  assert.deepEqual(result.requirements, []);
  assert.deepEqual(result.clientQuestions, []);
  assert.deepEqual(result.deliverables, []);

  const formatted = formatBriefForCopy(result);
  assert.match(formatted, /Confirmed Requirements \(0\)/);
  assert.match(formatted, /Unclear Requirements \(0\)/);
  assert.match(formatted, /Missing Requirements \(0\)/);
  assert.match(formatted, /Client Clarification Questions \(0\)/);
  assert.match(formatted, /Deliverables Checklist \(0 completed, 0 pending — 0%\)/);
});

test('8 & 9. formatBriefForCopy preserves edited fields, original evidence, and checklist states', () => {
  const editedBrief = {
    originalRequest: 'Raw original request quote stays intact.',
    summary: 'Edited project summary for kickoff.',
    requirements: [
      {
        id: 'R1',
        title: 'Edited Confirmed Title',
        status: 'CONFIRMED',
        evidence: 'exact original quote',
        reason: 'Edited explanation.',
      },
      {
        id: 'R2',
        title: 'Unclear Item',
        status: 'UNCLEAR',
        evidence: 'maybe later',
        reason: 'Needs confirmation.',
      },
      {
        id: 'R3',
        title: 'Missing Item',
        status: 'MISSING',
        evidence: '',
        reason: 'Not mentioned.',
      },
    ],
    clientQuestions: [
      {
        id: 'Q1',
        question: 'Edited question for client?',
        relatedRequirementIds: ['R2'],
      },
    ],
    deliverables: [
      { id: 'D1', title: 'Edited Deliverable One', done: true },
      { id: 'D2', title: 'Deliverable Two', done: false },
      { id: 'D3', title: 'Deliverable Three', done: false },
    ],
  };

  const text = formatBriefForCopy(editedBrief);

  assert.match(text, /# PROJECT BRIEF — BriefReady/);
  assert.match(text, /Edited project summary for kickoff\./);
  assert.match(text, /Raw original request quote stays intact\./);
  assert.match(text, /\[R1\] Edited Confirmed Title/);
  assert.match(text, /Original Evidence: "exact original quote"/);
  assert.match(text, /Explanation: Edited explanation\./);
  assert.match(text, /\[Q1\] Edited question for client\? \(Related: R2\)/);
  assert.match(text, /\[x\] \[D1\] Edited Deliverable One — Completed/);
  assert.match(text, /\[ \] \[D2\] Deliverable Two — Pending/);
  assert.match(text, /\[ \] \[D3\] Deliverable Three — Pending/);
  assert.match(text, /1 completed, 2 pending — 33%/);
});

test('10. copyTextToClipboard writes via navigator.clipboard, falls back on reject, and throws cleanly when unavailable', async () => {
  let written = '';
  const ok = await copyTextToClipboard('Brief content', {
    clipboard: {
      async writeText(val) {
        written = val;
      },
    },
    doc: null,
  });
  assert.equal(ok, true);
  assert.equal(written, 'Brief content');

  let execCopied = false;
  const fallbackOk = await copyTextToClipboard('Fallback content', {
    clipboard: {
      async writeText() {
        throw new Error('Permission denied');
      },
    },
    doc: {
      createElement() {
        return {
          value: '',
          style: {},
          setAttribute() {},
          focus() {},
          select() {},
        };
      },
      body: {
        appendChild() {},
        removeChild() {},
      },
      execCommand(cmd) {
        execCopied = cmd === 'copy';
        return true;
      },
    },
  });
  assert.equal(fallbackOk, true);
  assert.equal(execCopied, true);

  await assert.rejects(
    () =>
      copyTextToClipboard('Fail content', {
        clipboard: {
          async writeText() {
            throw new Error('Clipboard blocked');
          },
        },
        doc: null,
      }),
    /Clipboard copy failed \(Clipboard blocked\)/
  );
});
