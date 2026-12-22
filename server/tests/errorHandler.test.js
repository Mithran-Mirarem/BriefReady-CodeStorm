import test from 'node:test';
import assert from 'node:assert/strict';
import { errorHandler } from '../src/middleware/errorHandler.js';

function responseRecorder() {
  return {
    statusCode: null,
    payload: null,
    headersSent: false,
    status(value) { this.statusCode = value; return this; },
    json(value) { this.payload = value; return this; }
  };
}

test('keeps safe AI provider guidance visible in production errors', () => {
  const previous = process.env.NODE_ENV;
  process.env.NODE_ENV = 'production';
  const res = responseRecorder();
  errorHandler({ status: 503, code: 'AI_PROVIDER_UNAVAILABLE', message: 'Gemini is temporarily unavailable. Please retry.' }, {}, res, () => {});
  assert.equal(res.statusCode, 503);
  assert.equal(res.payload.code, 'AI_PROVIDER_UNAVAILABLE');
  assert.equal(res.payload.error, 'Gemini is temporarily unavailable. Please retry.');
  if (previous === undefined) delete process.env.NODE_ENV; else process.env.NODE_ENV = previous;
});

test('hides unexpected internal exception messages in production', () => {
  const previous = process.env.NODE_ENV;
  process.env.NODE_ENV = 'production';
  const res = responseRecorder();
  errorHandler({ status: 500, code: 'INTERNAL_ERROR', message: 'secret stack details' }, {}, res, () => {});
  assert.equal(res.statusCode, 500);
  assert.equal(res.payload.error, 'The server could not complete this request. Please try again.');
  if (previous === undefined) delete process.env.NODE_ENV; else process.env.NODE_ENV = previous;
});
