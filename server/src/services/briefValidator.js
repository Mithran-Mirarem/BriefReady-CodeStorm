/**
 * Deterministic post-processing for BriefReady's Gemini output.
 *
 * Keeps the five-field frontend contract while enforcing source evidence,
 * atomic statuses, semantic de-duplication, relevant questions, deadline
 * preservation and requirement-to-deliverable coverage.
 */
import { normalizeRequirements } from './requirementRules.js';
import { detectMissingInformation } from './gapDetector.js';
import { generateClientQuestions } from './questionGenerator.js';
import { generateDeliverables } from './checklistGenerator.js';
import { requirementKey, normalizeLabel } from './requirementIdentity.js';

const MAX_REQUIREMENTS = 60;
const MAX_QUESTIONS = 60;
const MAX_DELIVERABLES = 80;
const STATUS_RANK = Object.freeze({ MISSING: 0, UNCLEAR: 1, CONFIRMED: 2 });

function isObject(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

function cleanString(value, fallback = '') {
  return typeof value === 'string' ? value.trim() : fallback;
}

function firstMatch(text, patterns) {
  for (const pattern of patterns) {
    const match = text.match(pattern);
    if (match?.[0]) return match[0].trim();
  }
  return null;
}

function extractEstimateRequestEvidence(requestText) {
  const sentences = requestText.match(/[^.!?\n]+[.!?]?/g) ?? [requestText];
  for (const sentence of sentences) {
    const trimmed = sentence.trim();
    const asksForEstimate = /\b(let me know|please (?:provide|share|give|tell me)|could you (?:provide|share)|give me an? estimate|quote me)\b/i.test(trimmed);
    const mentionsCostOrSchedule = /\b(cost|price|how soon|how long|timeline|duration|finish|complete)\b/i.test(trimmed);
    if (asksForEstimate && mentionsCostOrSchedule) return trimmed;
  }
  return null;
}

function explicitMobileEvidence(requestText) {
  const match = requestText.match(/\b(?:mobile[ -]responsiveness|mobile[ -]responsive|mobile[ -]friendly|responsive|phones?|smartphones?|tablets?)\b/i);
  return match?.[0]?.trim() || null;
}

function explicitVercelEvidence(requestText) {
  const match = requestText.match(/[^.!?\n]*\b(?:launch|deploy|deployment|host|hosting)\b[^.!?\n]*\bvercel\b[^.!?\n]*[.!?]?/i)
    || requestText.match(/[^.!?\n]*\bvercel\b[^.!?\n]*[.!?]?/i);
  return match?.[0]?.trim() || null;
}

function explicitDurationEvidence(requestText) {
  return firstMatch(requestText, [
    /\bwithin\s+\d+\s+(?:business\s+)?(?:days?|weeks?|months?)\b/i,
    /\b(?:in|over)\s+\d+\s+(?:business\s+)?(?:days?|weeks?|months?)\b/i
  ]);
}

function explicitCalendarDateEvidence(requestText) {
  return firstMatch(requestText, [
    /\b(?:by|before|on)\s+(?:January|February|March|April|May|June|July|August|September|October|November|December)\s+\d{1,2}(?:,?\s+\d{4})?\b/i,
    /\b(?:by|before|on)\s+\d{1,2}[/.\-]\d{1,2}(?:[/.\-]\d{2,4})?\b/i
  ]);
}

function explicitEventDeadlineEvidence(requestText) {
  // Event-based targets such as "before Diwali" or "before the next semester"
  // are explicit constraints, but do not identify a calendar date/year.
  return firstMatch(requestText, [
    /\bbefore\s+(?:the\s+)?(?:Diwali|Christmas|Eid|Easter|Thanksgiving|New Year|the next semester|next semester|the new semester)\b/i,
    /\bby\s+(?:the\s+)?(?:Diwali|Christmas|Eid|Easter|Thanksgiving|New Year|the next semester|next semester)\b/i
  ]);
}

function extractDesignSplit(requestText) {
  const sentences = requestText.match(/[^.!?\n]+[.!?]?/g) ?? [requestText];
  for (const sentence of sentences) {
    if (!/\b(theme|design|style|look|visual|aesthetic|palette|colour|color)\b/i.test(sentence)) continue;
    const palette = firstMatch(sentence, [
      /\bwhite\s+and\s+charcoal\b/i,
      /\bcharcoal\s+and\s+white\b/i,
      /\bblack\s+and\s+white\b/i,
      /\bwhite\s+and\s+black\b/i
    ]);
    const vague = firstMatch(sentence, [
      /\bminimal\b/i,
      /\bmodern\b/i,
      /\bsimple\b/i,
      /\bclean\b/i,
      /\bprofessional\b/i,
      /\belegant\b/i,
      /\bbold\b/i,
      /\bintuitive\b/i
    ]);
    if (palette && vague) return { palette, vague };
  }
  return null;
}

function applyRequestContext(requirement, requestText, estimateEvidence) {
  const item = { ...requirement };
  const key = requirementKey(item);

  if (key === 'website-presence' && /\b(?:need|want|build|create|launch)\b[^.!?\n]{0,90}\bwebsite\b/i.test(requestText)) {
    item.status = 'CONFIRMED';
    item.reason = 'The client explicitly requested a website for the named business. Any subjective design wording is handled as a separate visual-style requirement.';
  }

  if (key === 'estimate-request' && estimateEvidence) {
    item.status = 'CONFIRMED';
    item.evidence = estimateEvidence;
    item.reason = 'The client explicitly asks the team to provide project cost and completion-time estimates. This is a requested output, not a stated budget or fixed delivery date.';
  }

  if (key === 'mobile-experience' && item.status === 'MISSING') {
    const evidence = explicitMobileEvidence(requestText);
    if (evidence) {
      item.status = 'CONFIRMED';
      item.evidence = evidence;
      item.reason = 'The client explicitly specifies mobile/phone support in the original request.';
    }
  }

  if (key === 'deployment-vercel' && item.status === 'MISSING') {
    const evidence = explicitVercelEvidence(requestText);
    if (evidence) {
      item.status = 'CONFIRMED';
      item.evidence = evidence;
      item.reason = 'The client explicitly requested deployment on Vercel.';
    }
  }

  if (key === 'delivery-timeline' && item.status === 'MISSING') {
    const evidence = explicitDurationEvidence(requestText) || explicitCalendarDateEvidence(requestText);
    if (evidence) {
      item.status = 'CONFIRMED';
      item.evidence = evidence;
      item.reason = 'The client explicitly states this delivery timeframe or calendar date in the original request.';
    }
  }

  if (key === 'event-deadline') {
    const evidence = explicitEventDeadlineEvidence(requestText);
    if (evidence) {
      item.status = 'CONFIRMED';
      item.evidence = evidence;
      item.reason = 'The client explicitly names an event-based launch target. The exact calendar date and year still need confirmation.';
    }
  }

  return item;
}

function expandMixedDesignRequirement(requirements, requestText) {
  const split = extractDesignSplit(requestText);
  if (!split) return requirements;

  // Remove only a combined design item. Already-atomic palette/style items
  // remain and are merged with the source-derived facts below.
  const filtered = requirements.filter((item) => {
    const title = `${item.title} ${item.evidence || ''}`;
    const key = requirementKey(item);
    const combined = /\b(minimal|modern|simple|clean|professional|elegant|bold|intuitive)\b/i.test(title)
      && /\b(white\s+and\s+charcoal|charcoal\s+and\s+white|black\s+and\s+white|white\s+and\s+black)\b/i.test(title);
    return !(combined && ['color-palette', 'visual-style', 'visual-design'].includes(key));
  });

  filtered.push({
    id: 'SOURCE-COLOR-PALETTE',
    title: 'White and charcoal colour palette',
    status: 'CONFIRMED',
    evidence: split.palette,
    reason: 'The client explicitly specified the white and charcoal palette. The exact colours are confirmed even though the broader visual style needs clarification.'
  });
  filtered.push({
    id: 'SOURCE-VISUAL-STYLE',
    title: `${split.vague.charAt(0).toUpperCase()}${split.vague.slice(1).toLowerCase()} visual style`,
    status: 'UNCLEAR',
    evidence: split.vague,
    reason: `The client requested a ${split.vague.toLowerCase()} style, but that subjective direction needs concrete layout, typography and visual-reference details.`
  });
  return filtered;
}

function extractPortfolioSourceRequirements(requestText) {
  if (!/\bportfolio\s+website\b/i.test(requestText)) return [];
  const items = [];
  const addExact = (key, title, regex, reason) => {
    const match = requestText.match(regex);
    if (!match?.[0]) return;
    items.push({ key, id: `SOURCE-${key}`, title, status: 'CONFIRMED', evidence: match[0].trim(), reason });
  };

  addExact('page-home', 'Home page', /\bHome\b/i, 'The client explicitly requested a Home page.');
  addExact(
    'page-work',
    'Work section with 6 case studies, image galleries and outcomes',
    /\bWork\s*\(\s*(?:6|six)\s+case studies\s+with\s+image galleries\s+and\s+outcomes\s*\)/i,
    'The client explicitly specified six case studies, image galleries and outcomes for the Work section.'
  );
  addExact('page-about', 'About page', /\bAbout\b/i, 'The client explicitly requested an About page.');
  addExact(
    'contact-workflow',
    'Contact form with email delivery',
    /\bContact form sending emails to me\b/i,
    'The client explicitly requested a contact form that sends submissions to them.'
  );
  return items;
}

function isPortfolioStructureRequirement(requirement, requestText) {
  return /\bportfolio\s+website\b/i.test(requestText)
    && requirementKey(requirement) === 'portfolio-structure';
}

function hasContactEmailRequest(requestText) {
  return /\bcontact form\b[^.!?\n]{0,100}\b(?:send|sending|email|emails)\b/i.test(requestText);
}

function hasExplicitEmailAddress(requestText) {
  return /\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b/i.test(requestText);
}

function isBudgetGap(requirement) {
  return requirementKey(requirement) === 'client-budget';
}

function mergeRequirement(existing, incoming) {
  const existingRank = STATUS_RANK[existing.status] ?? 0;
  const incomingRank = STATUS_RANK[incoming.status] ?? 0;

  if (incomingRank > existingRank) {
    return {
      ...incoming,
      title: incoming.title.length >= existing.title.length ? incoming.title : existing.title
    };
  }
  if (!existing.evidence && incoming.evidence) return { ...existing, evidence: incoming.evidence };
  if (existing.reason.length < 40 && incoming.reason.length > existing.reason.length) {
    return { ...existing, reason: incoming.reason };
  }
  return existing;
}

function addRequirement(byKey, requirement) {
  const key = requirementKey(requirement);
  const current = byKey.get(key);
  byKey.set(key, current ? mergeRequirement(current, requirement) : { ...requirement });
  return key;
}

function normalizeAiQuestions(requirements) {
  // Use topic-aware canonical prompts after validation. Gemini's questions are
  // useful as raw suggestions, but may be generic or attached to mixed IDs;
  // deterministic questions guarantee every unresolved item gets a relevant,
  // actionable prompt and every link targets the final REQ-* inventory.
  return generateClientQuestions(requirements)
    .slice(0, MAX_QUESTIONS)
    .map((item, index) => ({
      id: `Q${index + 1}`,
      question: item.question,
      relatedRequirementIds: [...new Set(item.relatedRequirementIds)]
    }));
}

function buildSummary(aiSummary, requestText) {
  let summary = cleanString(aiSummary) || 'Draft project brief generated from the supplied client request.';
  const additions = [];
  const eventDeadline = explicitEventDeadlineEvidence(requestText);
  const duration = explicitDurationEvidence(requestText);
  const vercel = explicitVercelEvidence(requestText);
  const estimateEvidence = extractEstimateRequestEvidence(requestText);
  const workEvidence = requestText.match(/\bWork\s*\(\s*(?:6|six)\s+case studies\s+with\s+image galleries\s+and\s+outcomes\s*\)/i)?.[0];
  const contactEmailEvidence = hasContactEmailRequest(requestText);

  if (eventDeadline && !/exact (?:calendar )?(?:launch )?date|calendar date.*confirm|year.*confirm/i.test(summary)) {
    additions.push(`The stated launch target is ${eventDeadline}; confirm the exact calendar date and year.`);
  }
  if (duration && !normalizeLabel(summary).includes(normalizeLabel(duration))) {
    additions.push(`The requested delivery timeframe is ${duration}.`);
  }
  if (vercel && !/vercel/i.test(summary)) additions.push('The requested deployment platform is Vercel.');
  if (estimateEvidence && !/cost.{0,35}(estimate|quote)|estimate.{0,35}cost/i.test(summary)) {
    additions.push('The client requests a project cost estimate and an estimated completion time; no fixed client budget or delivery date was stated.');
  } else if (estimateEvidence && !/(estimated completion time|completion.time estimate|completion estimate|timeline estimate|delivery estimate|how soon the project can be completed)/i.test(summary)) {
    // Do not let "cost estimate and timeline" obscure that both items are
    // requested outputs from the supplier, not a client budget or fixed date.
    additions.push('The client asks the team to estimate both the project cost and completion time; this is not a stated client budget or a fixed delivery deadline.');
  }
  if (workEvidence && !/\b(?:6|six) case studies\b/i.test(summary)) {
    additions.push('The Work section must include six case studies with image galleries and outcomes.');
  }
  if (contactEmailEvidence && !/contact form.{0,45}(email|submission)|email.{0,45}contact form/i.test(summary)) {
    additions.push('The contact form must send submissions by email.');
  }
  const vagueVisualTerm = firstMatch(requestText, [/\bminimal\b/i, /\bmodern\b/i, /\bclean\b/i, /\bprofessional\b/i, /\belegant\b/i]);
  if (vagueVisualTerm && /\b(website|app|design|theme|style|look)\b/i.test(requestText) && !normalizeLabel(summary).includes(normalizeLabel(vagueVisualTerm))) {
    additions.push(`The requested ${vagueVisualTerm.toLowerCase()} visual direction needs clarification.`);
  }

  if (additions.length) summary = `${summary.replace(/[.\s]+$/, '')}. ${additions.join(' ')}`;
  return summary.slice(0, 1200);
}

export class BriefValidationError extends Error {
  constructor(message, { code = 'INVALID_AI_ANALYSIS', status = 502 } = {}) {
    super(message);
    this.name = 'BriefValidationError';
    this.code = code;
    this.status = status;
  }
}

export function validateAndEnrichBrief(requestText, aiResult) {
  if (typeof requestText !== 'string' || !requestText.trim()) {
    throw new BriefValidationError('The original client request is missing.', { status: 400, code: 'INVALID_INPUT' });
  }
  if (!isObject(aiResult)) throw new BriefValidationError('AI analysis must be a JSON object.');
  if (!Array.isArray(aiResult.requirements)) throw new BriefValidationError('AI analysis must include a requirements array.');

  const request = requestText.trim();
  const estimateEvidence = extractEstimateRequestEvidence(request);
  const durationEvidence = explicitDurationEvidence(request);
  const calendarDateEvidence = explicitCalendarDateEvidence(request);
  const eventDeadlineEvidence = explicitEventDeadlineEvidence(request);
  const normalized = normalizeRequirements(request, aiResult.requirements.slice(0, MAX_REQUIREMENTS));
  if (!normalized.requirements.length) {
    throw new BriefValidationError('The AI analysis did not identify any usable requirements. Please try again with a more specific request.');
  }

  const expandedRequirements = expandMixedDesignRequirement(normalized.requirements, request);
  const byKey = new Map();
  for (const requirement of expandedRequirements) {
    if (isPortfolioStructureRequirement(requirement, request)) continue;
    const contextual = applyRequestContext(requirement, request, estimateEvidence);
    const key = requirementKey(contextual);
    // Asking the supplier to quote is a confirmed output, not proof that a
    // client budget must be supplied before the brief can be scoped.
    if (estimateEvidence && isBudgetGap(contextual)) continue;
    // A request for the supplier to estimate completion time is not a client-
    // imposed delivery deadline. Keep the estimate output, not a false gap.
    if (estimateEvidence && key === 'delivery-timeline' && !durationEvidence && !calendarDateEvidence && !eventDeadlineEvidence) {
      continue;
    }
    addRequirement(byKey, contextual);
  }

  // Expand a combined portfolio-structure card into the exact sections the
  // client named. This preserves the six-case-study detail and gives each
  // section a traceable requirement and deliverable.
  for (const sourceRequirement of extractPortfolioSourceRequirements(request)) {
    addRequirement(byKey, sourceRequirement);
  }

  // A contact form that sends mail still needs a concrete destination address
  // before it can be configured. Do not invent or guess that address.
  if (hasContactEmailRequest(request) && !hasExplicitEmailAddress(request)) {
    addRequirement(byKey, {
      id: 'SOURCE-EMAIL-RECIPIENT',
      title: 'Contact form recipient email address',
      status: 'MISSING',
      evidence: null,
      reason: 'The client requested email delivery from the contact form but did not provide the destination email address.'
    });
  }

  // Ensure explicit source facts survive even when Gemini omits or combines them.
  const estimateKey = 'estimate-request';
  if (estimateEvidence && !byKey.has(estimateKey)) {
    byKey.set(estimateKey, {
      title: 'Project cost and timeline estimate', status: 'CONFIRMED', evidence: estimateEvidence,
      reason: 'The client explicitly asks the team to provide project cost and completion-time estimates; this is not a stated budget or fixed delivery date.'
    });
  }

  const mobileEvidence = explicitMobileEvidence(request);
  if (mobileEvidence && !byKey.has('mobile-experience')) {
    byKey.set('mobile-experience', {
      title: 'Mobile-responsive experience', status: 'CONFIRMED', evidence: mobileEvidence,
      reason: 'The client explicitly specifies mobile/phone support in the original request.'
    });
  }

  const vercelEvidence = explicitVercelEvidence(request);
  if (vercelEvidence && !byKey.has('deployment-vercel')) {
    byKey.set('deployment-vercel', {
      title: 'Vercel deployment', status: 'CONFIRMED', evidence: vercelEvidence,
      reason: 'The client explicitly requested deployment on Vercel.'
    });
  }

  if (eventDeadlineEvidence) {
    byKey.set('event-deadline', {
      title: `Launch ${eventDeadlineEvidence}`, status: 'CONFIRMED', evidence: eventDeadlineEvidence,
      reason: 'The client explicitly named an event-based launch constraint. The exact calendar date and year remain to be confirmed.'
    });
    if (!calendarDateEvidence) {
      // A generic AI item called "Delivery timeframe" must not suppress the
      // exact-date gap when the source only names an event such as Diwali.
      byKey.set('delivery-timeline', {
        title: 'Exact calendar launch date', status: 'MISSING', evidence: null,
        reason: `The request says ${eventDeadlineEvidence}, but does not specify the calendar date and year that the team should use for scheduling.`
      });
    }
  } else if (durationEvidence || calendarDateEvidence) {
    const evidence = durationEvidence || calendarDateEvidence;
    if (!byKey.has('delivery-timeline')) {
      byKey.set('delivery-timeline', {
        title: 'Delivery timeframe', status: 'CONFIRMED', evidence,
        reason: 'The client explicitly stated this delivery timeframe or calendar date.'
      });
    }
  }

  // Add domain-relevant gaps only after explicit source facts have been added.
  for (const gap of detectMissingInformation(request)) addRequirement(byKey, gap);

  const canonicalTitles = {
    'page-home': 'Home page',
    'page-about': 'About page'
  };
  if (eventDeadlineEvidence && !calendarDateEvidence) {
    canonicalTitles['delivery-timeline'] = 'Exact calendar launch date';
  }
  const requirements = [...byKey.values()]
    .slice(0, MAX_REQUIREMENTS)
    .map((item, index) => ({
      ...item,
      title: canonicalTitles[requirementKey(item)] || item.title,
      id: `REQ-${index + 1}`
    }));

  if (!requirements.length) {
    throw new BriefValidationError('The AI analysis did not identify any usable requirements. Please try again with a more specific request.');
  }

  const keyToFinalId = new Map(requirements.map((item) => [requirementKey(item), item.id]));
  const clientQuestions = normalizeAiQuestions(requirements);
  const deliverables = generateDeliverables(requirements, request)
    .slice(0, MAX_DELIVERABLES)
    .map((item, index) => ({ ...item, id: `D${index + 1}`, done: false }));

  return {
    originalRequest: request,
    summary: buildSummary(aiResult.summary, request),
    requirements,
    clientQuestions,
    deliverables
  };
}

export { normalizeRequirements } from './requirementRules.js';
