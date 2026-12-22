import test from 'node:test';
import assert from 'node:assert/strict';
import {
  evidenceSupportedByRequest,
  validateRequirement,
  normalizeRequirements,
  detectMissingInformation,
  generateClientQuestions,
  generateDeliverables
} from '../src/index.js';

const bakery = 'I need a modern website for my bakery with a menu and online orders. Keep it simple. Need it ASAP.';

test('evidence verification accepts exact contiguous quotes only', () => {
  assert.equal(evidenceSupportedByRequest(bakery, 'online orders'), true);
  assert.equal(evidenceSupportedByRequest(bakery, 'customers can pay online'), false);
  assert.equal(evidenceSupportedByRequest(bakery, 'Online Orders'), false);
});

test('confirmed items with missing or paraphrased evidence are downgraded to MISSING', () => {
  const result = validateRequirement('Build a bakery site.', {
    id: 'R1', title: 'Online payments', status: 'CONFIRMED',
    evidence: 'Customers can pay by card', reason: 'The client wants payments.'
  });
  assert.equal(result.requirement.status, 'MISSING');
  assert.equal(result.requirement.evidence, null);
  assert.ok(result.errors.length > 0);
});

test('vague phrases with exact evidence remain UNCLEAR', () => {
  const result = validateRequirement('Build a modern site.', {
    id: 'R1', title: 'Visual design direction', status: 'CONFIRMED',
    evidence: 'modern', reason: 'The design should be modern.'
  });
  assert.equal(result.requirement.status, 'UNCLEAR');
  assert.equal(result.requirement.evidence, 'modern');
});

test('missing requirements always have null evidence', () => {
  const result = validateRequirement('Build a site.', {
    id: 'R1', title: 'Payment method', status: 'MISSING',
    evidence: 'pay online', reason: 'Not stated.'
  });
  assert.equal(result.requirement.evidence, null);
});

test('duplicate requirement IDs are normalized', () => {
  const result = normalizeRequirements('A website with a menu.', [
    { id: 'R1', title: 'Website', status: 'CONFIRMED', evidence: 'website', reason: 'Requested.' },
    { id: 'R1', title: 'Menu', status: 'CONFIRMED', evidence: 'menu', reason: 'Requested.' }
  ]);
  assert.equal(new Set(result.requirements.map((item) => item.id)).size, 2);
});

test('domain gap detector finds commerce-specific decisions without generic scope expansion', () => {
  const gaps = detectMissingInformation(bakery);
  const titles = gaps.map((item) => item.title);
  assert.ok(titles.includes('Payment method'));
  assert.ok(titles.includes('Order fulfilment'));
  assert.ok(titles.includes('Responsive/mobile requirements'));
  assert.ok(titles.includes('Delivery timeline'));
  assert.ok(titles.includes('Content ownership and updates'));
  assert.ok(!titles.includes('Database selection'));
});

test('question generator links every unresolved requirement to its own ID', () => {
  const questions = generateClientQuestions([
    { id: 'R1', title: 'Payment method', status: 'MISSING' },
    { id: 'R2', title: 'Visual design direction', status: 'UNCLEAR' },
    { id: 'R3', title: 'Website', status: 'CONFIRMED' }
  ]);
  assert.equal(questions.length, 2);
  assert.deepEqual(questions[0].relatedRequirementIds, ['R1']);
  assert.deepEqual(questions[1].relatedRequirementIds, ['R2']);
});

test('checklist generator returns stable IDs and unchecked items', () => {
  const items = generateDeliverables([
    { id: 'R1', title: 'Online ordering', status: 'CONFIRMED' },
    { id: 'R2', title: 'Payment method', status: 'MISSING' }
  ]);
  assert.deepEqual(items.map((item) => item.id), ['D1', 'D2']);
  assert.ok(items.every((item) => item.done === false));
});
