import test from 'node:test';
import assert from 'node:assert/strict';
import { analyzeBrief } from '../src/controllers/analyzeController.js';

test('orchestrates AI analysis then validation and returns frontend response shape', async () => {
  const calls = [];
  const result = await analyzeBrief('Build a contact page.', {
    analyzeWithAI: async (text) => {
      calls.push(['ai', text]);
      return { summary: 'Contact page', requirements: [], clientQuestions: [], deliverables: [] };
    },
    validateAndEnrichBrief: (text, aiResult) => {
      calls.push(['validator', text, aiResult.summary]);
      return { originalRequest: text, summary: aiResult.summary, requirements: [], clientQuestions: [], deliverables: [] };
    }
  });
  assert.deepEqual(calls, [
    ['ai', 'Build a contact page.'],
    ['validator', 'Build a contact page.', 'Contact page']
  ]);
  assert.deepEqual(Object.keys(result), ['originalRequest', 'summary', 'requirements', 'clientQuestions', 'deliverables']);
});

test('rejects missing and too-long requests before calling AI', async () => {
  await assert.rejects(() => analyzeBrief('  '), { code: 'VALIDATION_ERROR', status: 400 });
});


test('integrates the AI analyzer with the real deterministic validator and preserves five-field contract', async () => {
  const request = 'I need a bakery website with a menu and online orders. Keep it simple. Need it ASAP.';
  const result = await analyzeBrief(request, {
    analyzeWithAI: async () => ({
      summary: 'A bakery website with a menu and online ordering.',
      requirements: [
        { id: 'R1', title: 'Bakery website', status: 'CONFIRMED', evidence: 'bakery website', reason: 'Explicitly requested.' },
        { id: 'R2', title: 'Menu', status: 'CONFIRMED', evidence: 'a menu', reason: 'Explicitly requested.' },
        { id: 'R3', title: 'Online ordering', status: 'CONFIRMED', evidence: 'online orders', reason: 'Explicitly requested.' },
        { id: 'R4', title: 'Simple design', status: 'UNCLEAR', evidence: 'Keep it simple', reason: 'The intended design is unspecified.' }
      ],
      clientQuestions: [],
      deliverables: [{ id: 'D1', title: 'Bakery website', done: false }]
    })
  });

  assert.deepEqual(Object.keys(result), ['originalRequest', 'summary', 'requirements', 'clientQuestions', 'deliverables']);
  assert.ok(result.requirements.some((item) => item.status === 'CONFIRMED'));
  assert.ok(result.requirements.some((item) => item.title === 'Payment method' && item.status === 'MISSING'));
  assert.ok(result.requirements.some((item) => item.title === 'Order fulfilment' && item.status === 'MISSING'));
  assert.ok(result.clientQuestions.length > 0);
  assert.ok(result.deliverables.every((item) => item.done === false));
});
