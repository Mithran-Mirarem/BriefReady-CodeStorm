import { ALLOWED_STATUSES, evidenceSupportedByRequest, containsVagueTerm } from './evidenceValidator.js';

function cleanText(value) {
  return typeof value === 'string' ? value.trim() : '';
}

/**
 * A vague adjective anywhere in a long source quotation must not downgrade an
 * unrelated fact. Only mark the requirement unclear when its own title denotes
 * a qualitative design, performance or usability expectation.
 */
function isVagueRequirement(title, evidence) {
  const titleIsQualitative = /\b(modern|minimal|simple|clean|professional|elegant|bold|intuitive|fast|quick|secure|scalable|robust|user friendly|easy to use|performance|usability|visual|design|style|theme|appearance|aesthetic)\b/i.test(title);
  if (containsVagueTerm(title)) return true;
  return titleIsQualitative && containsVagueTerm(evidence);
}

export function validateRequirement(originalRequest, requirement, index = 0) {
  const errors = [];
  if (!requirement || typeof requirement !== 'object' || Array.isArray(requirement)) {
    return { requirement: null, errors: [`Requirement ${index + 1} is not a valid object.`] };
  }

  const position = index + 1;
  const title = cleanText(requirement.title);
  const rawStatus = cleanText(requirement.status).toUpperCase();
  const evidence = cleanText(requirement.evidence);
  let status = rawStatus;
  let reason = cleanText(requirement.reason) || 'Review this requirement with the client.';

  if (!title) errors.push(`Requirement ${position} has an empty title.`);
  if (!ALLOWED_STATUSES.includes(rawStatus)) {
    errors.push(`Requirement ${position} has invalid status "${String(requirement.status ?? '')}".`);
    status = evidence ? 'UNCLEAR' : 'MISSING';
  }

  if (status === 'MISSING') {
    if (evidence) errors.push(`Missing requirement "${title || position}" must have null evidence.`);
  } else if (!evidence || !evidenceSupportedByRequest(originalRequest, evidence)) {
    errors.push(`Requirement "${title || position}" has evidence that is absent or not an exact quote from the request.`);
    status = 'MISSING';
    reason = `The supplied quotation could not be verified in the original request. Treat this as unresolved and ask the client. ${reason}`;
  } else if (status === 'CONFIRMED' && isVagueRequirement(title, evidence)) {
    status = 'UNCLEAR';
    reason = `The quoted wording "${evidence}" contains a subjective quality expectation that needs client clarification. ${reason}`;
  }

  return {
    requirement: {
      id: cleanText(requirement.id) || `R${position}`,
      title: title || `Requirement ${position}`,
      status,
      evidence: status === 'MISSING' ? null : evidence,
      reason: reason.slice(0, 500)
    },
    errors
  };
}

export function normalizeRequirements(originalRequest, requirements) {
  if (!Array.isArray(requirements)) {
    return { requirements: [], errors: ['The "requirements" field must be an array.'] };
  }

  const normalized = [];
  const errors = [];
  const seenIds = new Set();

  for (let index = 0; index < requirements.length; index += 1) {
    const result = validateRequirement(originalRequest, requirements[index], index);
    errors.push(...result.errors);
    if (!result.requirement) continue;

    let id = result.requirement.id;
    if (seenIds.has(id)) {
      id = `R${normalized.length + 1}`;
      while (seenIds.has(id)) id = `R${Number(id.slice(1)) + 1}`;
      errors.push(`Duplicate requirement ID was safely renumbered to "${id}".`);
    }
    seenIds.add(id);
    normalized.push({ ...result.requirement, id });
  }

  return { requirements: normalized, errors };
}
