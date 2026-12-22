import { analyzeWithAI } from '../services/aiAnalyzer.js';
import { validateAndEnrichBrief } from '../services/briefValidator.js';

export async function analyzeBrief(requestText, dependencies = {}) {
  if (typeof requestText !== 'string' || !requestText.trim()) {
    const error = new Error('Please provide a project request in requestText.');
    error.code = 'VALIDATION_ERROR';
    error.status = 400;
    throw error;
  }

  const normalizedRequest = requestText.trim();
  const maxChars = Number(process.env.MAX_REQUEST_CHARS || 12000);
  if (normalizedRequest.length > maxChars) {
    const error = new Error(`Your request is too long. Please keep it under ${maxChars.toLocaleString()} characters.`);
    error.code = 'REQUEST_TOO_LONG';
    error.status = 413;
    throw error;
  }

  const ai = dependencies.analyzeWithAI ?? analyzeWithAI;
  const validator = dependencies.validateAndEnrichBrief ?? validateAndEnrichBrief;

  const aiResult = await ai(normalizedRequest);
  return validator(normalizedRequest, aiResult);
}

export function createAnalyzeController(dependencies = {}) {
  return async function analyzeController(req, res, next) {
    try {
      const result = await analyzeBrief(req.body?.requestText, dependencies);
      return res.status(200).json(result);
    } catch (error) {
      return next(error);
    }
  };
}
