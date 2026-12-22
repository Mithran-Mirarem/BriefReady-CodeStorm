const SAFE_PUBLIC_ERROR_CODES = new Set([
  'VALIDATION_ERROR', 'REQUEST_TOO_LONG', 'INVALID_JSON_BODY', 'NOT_FOUND',
  'RATE_LIMITED', 'AI_NOT_CONFIGURED', 'AI_INVALID_REQUEST', 'AI_TIMEOUT',
  'AI_RATE_LIMITED', 'AI_PROVIDER_UNAVAILABLE', 'AI_PROVIDER_ERROR',
  'AI_MODEL_UNAVAILABLE', 'AI_AUTH_ERROR', 'AI_BAD_REQUEST', 'AI_BLOCKED',
  'AI_INVALID_JSON', 'AI_EMPTY_RESPONSE', 'AI_OUTPUT_TRUNCATED',
  'INVALID_AI_ANALYSIS', 'INVALID_INPUT'
]);

export function notFoundHandler(req, res) {
  res.status(404).json({
    error: 'Route not found.',
    code: 'NOT_FOUND'
  });
}

export function errorHandler(error, req, res, next) {
  if (res.headersSent) return next(error);
  const status = Number.isInteger(error?.status) && error.status >= 400 && error.status <= 599
    ? error.status
    : 500;
  const errorCode = error?.type === 'entity.parse.failed'
    ? 'INVALID_JSON_BODY'
    : (error?.code || 'INTERNAL_ERROR');
  const isProduction = process.env.NODE_ENV === 'production';
  const safeMessage = typeof error?.message === 'string' && error.message.trim()
    ? error.message
    : 'An unexpected server error occurred.';
  const message = isProduction && !SAFE_PUBLIC_ERROR_CODES.has(errorCode)
    ? 'The server could not complete this request. Please try again.'
    : safeMessage;

  // Do not log client request text, prompts, credentials, or provider response bodies.
  console.error(`[BriefReady API] ${errorCode} (${status})`);
  return res.status(status).json({ error: message, code: errorCode });
}
