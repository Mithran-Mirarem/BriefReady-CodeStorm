import test from 'node:test';
import assert from 'node:assert/strict';
import { validateAndEnrichBrief } from '../src/services/briefValidator.js';

const bakeryRequest = 'I need a modern website for my bakery with a menu and online orders. Keep it simple. Need it ASAP.';

test('keeps explicit bakery features confirmed and vague wording unclear', () => {
  const result = validateAndEnrichBrief(bakeryRequest, {
    summary: 'A bakery website with a menu and online ordering.',
    requirements: [
      { id: 'R1', title: 'Bakery website', status: 'CONFIRMED', evidence: 'website for my bakery', reason: 'Explicitly requested.' },
      { id: 'R2', title: 'Modern visual style', status: 'CONFIRMED', evidence: 'modern', reason: 'Explicitly requested.' },
      { id: 'R3', title: 'Online ordering', status: 'CONFIRMED', evidence: 'online orders', reason: 'Explicitly requested.' }
    ],
    clientQuestions: [],
    deliverables: [{ id: 'D1', title: 'Bakery website and ordering', done: true }]
  });
  assert.equal(result.requirements[0].status, 'CONFIRMED');
  assert.equal(result.requirements[1].status, 'UNCLEAR');
  assert.equal(result.requirements[2].status, 'CONFIRMED');
  assert.equal(result.originalRequest, bakeryRequest);
  assert.ok(result.requirements.some((item) => item.title === 'Payment method' && item.status === 'MISSING'));
  assert.ok(result.requirements.some((item) => item.title === 'Order fulfilment' && item.status === 'MISSING'));
  assert.ok(result.clientQuestions.length >= 2);
  assert.ok(result.deliverables.length > 1);
  assert.ok(result.deliverables.every((item) => item.done === false));
});

test('unsupported quote is demoted to MISSING and never shown as fabricated evidence', () => {
  const result = validateAndEnrichBrief('Build a portfolio website.', {
    summary: 'Portfolio website',
    requirements: [{ id: 'R1', title: 'Admin dashboard', status: 'CONFIRMED', evidence: 'include an admin dashboard', reason: 'Model assumption.' }],
    clientQuestions: [],
    deliverables: []
  });
  assert.equal(result.requirements[0].status, 'MISSING');
  assert.equal(result.requirements[0].evidence, null);
  assert.ok(result.clientQuestions.some((item) => item.relatedRequirementIds.includes('REQ-1')));
});

test('keeps missing evidence null and question links valid', () => {
  const result = validateAndEnrichBrief('Create a contact page.', {
    summary: 'Contact page',
    requirements: [
      { id: 'R1', title: 'Contact page', status: 'CONFIRMED', evidence: 'contact page', reason: 'Explicit.' },
      { id: 'R2', title: 'Contact email', status: 'MISSING', evidence: null, reason: 'No address stated.' }
    ],
    clientQuestions: [{ id: 'Q1', question: 'What contact email should be shown?', relatedRequirementIds: ['R2', 'NOPE'] }],
    deliverables: []
  });
  assert.equal(result.requirements[1].evidence, null);
  assert.deepEqual(result.clientQuestions[0].relatedRequirementIds, ['REQ-2']);
  assert.deepEqual(Object.keys(result), ['originalRequest', 'summary', 'requirements', 'clientQuestions', 'deliverables']);
});

test('rejects malformed request and non-object AI result', () => {
  assert.throws(() => validateAndEnrichBrief(' ', {}), { code: 'INVALID_INPUT' });
  assert.throws(() => validateAndEnrichBrief('Build a website.', null), { code: 'INVALID_AI_ANALYSIS' });
});

test('rejects empty requirements instead of emitting an empty brief', () => {
  assert.throws(() => validateAndEnrichBrief('Build a website.', {
    summary: 'Website', requirements: [], clientQuestions: [], deliverables: []
  }), { code: 'INVALID_AI_ANALYSIS' });
});
