/** Evidence helpers. Quotes must be exact contiguous text from the original request. */
export const ALLOWED_STATUSES = Object.freeze(['CONFIRMED', 'UNCLEAR', 'MISSING']);

export function normalizeText(value) {
  return typeof value === 'string'
    ? value.toLowerCase().replace(/[^a-z0-9]+/g, ' ').replace(/\s+/g, ' ').trim()
    : '';
}

export function evidenceSupportedByRequest(originalRequest, evidence) {
  if (typeof originalRequest !== 'string' || typeof evidence !== 'string') return false;
  const quote = evidence.trim();
  return quote.length > 0 && originalRequest.includes(quote);
}

export function titleAndEvidenceSupported(originalRequest, title, evidence) {
  return typeof title === 'string' && title.trim().length > 0
    && evidenceSupportedByRequest(originalRequest, evidence);
}

export function containsVagueTerm(value) {
  if (typeof value !== 'string') return false;
  const terms = [
    'modern', 'simple', 'asap', 'user-friendly', 'user friendly', 'fast', 'quick',
    'professional', 'affordable', 'attractive', 'intuitive', 'robust', 'scalable',
    'secure', 'high quality', 'high-quality', 'easy to use', 'soon', 'best',
    'minimal', 'clean', 'elegant', 'bold', 'seamless', 'beautiful'
  ];
  const lower = value.toLowerCase();
  return terms.some((term) => {
    const escaped = term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    return new RegExp(`(^|[^a-z0-9])${escaped}([^a-z0-9]|$)`, 'i').test(lower);
  });
}
