const ALLOWED_STATUSES = ['CONFIRMED', 'UNCLEAR', 'MISSING'];
// A provider retry window can exceed the original 30s browser timeout.
const DEFAULT_TIMEOUT_MS = 100000;

/**
 * Custom error class with structured error codes for friendly UI display.
 */
export class ApiError extends Error {
  constructor(message, { code = 'API_ERROR', status = null, cause = null } = {}) {
    super(message);
    this.name = 'ApiError';
    this.code = code;
    this.status = status;
    if (cause) {
      this.cause = cause;
    }
  }
}

/**
 * Normalize VITE_API_BASE_URL (strip whitespace and trailing slashes).
 * Falls back to same-origin relative path when unset.
 */
export function getApiBaseUrl(overrideBaseUrl) {
  const raw =
    overrideBaseUrl !== undefined
      ? overrideBaseUrl
      : typeof import.meta !== 'undefined' && import.meta.env
        ? import.meta.env.VITE_API_BASE_URL
        : '';

  return typeof raw === 'string' ? raw.trim().replace(/\/+$/, '') : '';
}

function isPlainObject(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

/**
 * Strictly validate and normalize the backend /api/analyze response
 * without renaming fields or fabricating analysis content.
 */
export function validateAnalysisResponse(payload, fallbackRequestText = '') {
  if (!isPlainObject(payload)) {
    throw new ApiError(
      'The server returned an unexpected response format (expected a JSON object).',
      { code: 'INVALID_RESPONSE' }
    );
  }

  const hasCoreField =
    'requirements' in payload ||
    'summary' in payload ||
    'clientQuestions' in payload ||
    'deliverables' in payload;

  if (!hasCoreField) {
    throw new ApiError(
      'The server response is missing the expected BriefReady analysis fields.',
      { code: 'INVALID_RESPONSE' }
    );
  }

  if (payload.originalRequest !== undefined && typeof payload.originalRequest !== 'string') {
    throw new ApiError('Invalid "originalRequest" field returned by the server.', {
      code: 'INVALID_RESPONSE',
    });
  }

  if (payload.summary !== undefined && typeof payload.summary !== 'string') {
    throw new ApiError('Invalid "summary" field returned by the server.', {
      code: 'INVALID_RESPONSE',
    });
  }

  if (!Array.isArray(payload.requirements)) {
    throw new ApiError('The server response must include a "requirements" array.', {
      code: 'INVALID_RESPONSE',
    });
  }

  if (payload.clientQuestions !== undefined && !Array.isArray(payload.clientQuestions)) {
    throw new ApiError('Invalid "clientQuestions" field returned by the server (expected an array).', {
      code: 'INVALID_RESPONSE',
    });
  }

  if (payload.deliverables !== undefined && !Array.isArray(payload.deliverables)) {
    throw new ApiError('Invalid "deliverables" field returned by the server (expected an array).', {
      code: 'INVALID_RESPONSE',
    });
  }

  const requirements = payload.requirements.map((item, index) => {
    if (!isPlainObject(item)) {
      throw new ApiError(`Requirement at position ${index + 1} is not a valid object.`, {
        code: 'INVALID_RESPONSE',
      });
    }

    const status = typeof item.status === 'string' ? item.status.trim().toUpperCase() : '';
    if (!ALLOWED_STATUSES.includes(status)) {
      throw new ApiError(
        `Requirement "${item.id || `index ${index + 1}`}" has an invalid status "${String(item.status ?? '')}". Expected CONFIRMED, UNCLEAR, or MISSING.`,
        { code: 'INVALID_RESPONSE' }
      );
    }

    return {
      id: typeof item.id === 'string' && item.id.trim() ? item.id.trim() : `R${index + 1}`,
      title: typeof item.title === 'string' ? item.title : '',
      status,
      evidence: typeof item.evidence === 'string' ? item.evidence : '',
      reason: typeof item.reason === 'string' ? item.reason : '',
    };
  });

  const clientQuestions = (payload.clientQuestions ?? []).map((item, index) => {
    if (!isPlainObject(item)) {
      throw new ApiError(`Client question at position ${index + 1} is not a valid object.`, {
        code: 'INVALID_RESPONSE',
      });
    }

    const relatedRequirementIds = Array.isArray(item.relatedRequirementIds)
      ? item.relatedRequirementIds.filter((id) => typeof id === 'string' && id.trim().length > 0)
      : [];

    return {
      id: typeof item.id === 'string' && item.id.trim() ? item.id.trim() : `Q${index + 1}`,
      question: typeof item.question === 'string' ? item.question : '',
      relatedRequirementIds,
    };
  });

  const deliverables = (payload.deliverables ?? []).map((item, index) => {
    if (!isPlainObject(item)) {
      throw new ApiError(`Deliverable at position ${index + 1} is not a valid object.`, {
        code: 'INVALID_RESPONSE',
      });
    }

    return {
      id: typeof item.id === 'string' && item.id.trim() ? item.id.trim() : `D${index + 1}`,
      title: typeof item.title === 'string' ? item.title : '',
      done: Boolean(item.done),
    };
  });

  return {
    originalRequest:
      typeof payload.originalRequest === 'string' && payload.originalRequest.length > 0
        ? payload.originalRequest
        : fallbackRequestText,
    summary: typeof payload.summary === 'string' ? payload.summary : '',
    requirements,
    clientQuestions,
    deliverables,
  };
}

/**
 * Call POST /api/analyze with the client's raw request text.
 * Never returns mock data; throws ApiError for validation, HTTP, network, or schema failures.
 */
export async function analyzeRequest(
  requestText,
  { fetchImpl = fetch, baseUrl, signal, timeoutMs = DEFAULT_TIMEOUT_MS } = {}
) {
  const cleanedText = typeof requestText === 'string' ? requestText.trim() : '';

  if (!cleanedText) {
    throw new ApiError('Please paste or type a client project request before analyzing.', {
      code: 'VALIDATION_ERROR',
    });
  }

  const resolvedBaseUrl = getApiBaseUrl(baseUrl);
  const endpoint = `${resolvedBaseUrl}/api/analyze`;

  const timeoutController = new AbortController();
  const timeoutId = setTimeout(() => timeoutController.abort(), timeoutMs);

  let combinedSignal = timeoutController.signal;
  const onExternalAbort = () => timeoutController.abort();
  if (signal) {
    if (signal.aborted) {
      clearTimeout(timeoutId);
      throw new ApiError('Analysis request was cancelled.', { code: 'ABORTED' });
    }
    signal.addEventListener('abort', onExternalAbort, { once: true });
    combinedSignal = timeoutController.signal;
  }

  let response;
  try {
    response = await fetchImpl(endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify({ requestText: cleanedText }),
      signal: combinedSignal,
    });
  } catch (err) {
    if (err?.name === 'AbortError') {
      if (signal?.aborted) {
        throw new ApiError('Analysis request was cancelled.', { code: 'ABORTED', cause: err });
      }
      throw new ApiError(
        'The analysis request timed out. Please verify the backend service is responsive and try again.',
        { code: 'TIMEOUT_ERROR', cause: err }
      );
    }

    const targetLabel = resolvedBaseUrl || 'the backend API (/api/analyze)';
    throw new ApiError(
      `Unable to reach ${targetLabel}. Confirm the backend server is running and VITE_API_BASE_URL is configured correctly.`,
      { code: 'NETWORK_ERROR', cause: err }
    );
  } finally {
    clearTimeout(timeoutId);
    if (signal) {
      signal.removeEventListener('abort', onExternalAbort);
    }
  }

  const rawBody = await response.text();
  let parsedBody = null;
  let parseError = null;

  if (rawBody.trim().length > 0) {
    try {
      parsedBody = JSON.parse(rawBody);
    } catch (err) {
      parseError = err;
    }
  }

  if (!response.ok) {
    const serverMessage =
      isPlainObject(parsedBody) && typeof parsedBody.error === 'string' && parsedBody.error.trim()
        ? parsedBody.error.trim()
        : isPlainObject(parsedBody) && typeof parsedBody.message === 'string' && parsedBody.message.trim()
          ? parsedBody.message.trim()
          : '';

    const message = serverMessage
      ? `Analysis failed (${response.status}): ${serverMessage}`
      : `Analysis failed with HTTP ${response.status}${response.statusText ? ` ${response.statusText}` : ''}.`;

    throw new ApiError(message, {
      code: 'HTTP_ERROR',
      status: response.status,
    });
  }

  if (parseError) {
    throw new ApiError(
      'The server returned invalid JSON that could not be read. Please check the /api/analyze response.',
      { code: 'INVALID_JSON', status: response.status, cause: parseError }
    );
  }

  if (rawBody.trim().length === 0) {
    throw new ApiError(
      'The server returned an empty response body. Expected structured brief JSON.',
      { code: 'INVALID_RESPONSE', status: response.status }
    );
  }

  return validateAnalysisResponse(parsedBody, cleanedText);
}

export { ALLOWED_STATUSES };
