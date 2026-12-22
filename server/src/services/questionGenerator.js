import { requirementKey } from './requirementIdentity.js';

const QUESTION_BY_KEY = {
  'performance': 'What loading or response-time target would you consider acceptable, and which actions need to feel fast for staff or customers?',
  'usability': 'Which tasks should employees and customers be able to complete easily? Please describe the main user journeys and any accessibility or usability expectations.',
  'client-budget': 'Is there a budget range or spending limit the proposed solution should fit within?',
  'email-recipient': 'Which email address should receive messages submitted through the contact form?',
  'website-presence': 'What type of website or primary audience should this project serve?',
  'payment-method': 'Should customers pay online, pay when they collect the order, or have both options? Which payment methods should be accepted?',
  'order-workflow': 'For pickup orders, should customers choose a pickup date or time slot? What customer details and confirmation notifications should the workflow collect or send?',
  'mobile-experience': 'Which devices and screen sizes must the experience support, and are there any mobile-specific behaviours to include?',
  'delivery-timeline': 'What is the exact calendar launch date, including the year, and when does the project timeline start?',
  'event-deadline': 'The request names an event as the launch target. Which calendar date and year should the team use as the actual deadline?',
  'visual-style': 'What visual characteristics should define this style? Please describe the layout, typography and interaction expectations, and share reference sites if available.',
  'color-palette': 'Are the requested colours the complete palette, or should supporting accent colours also be used?',
  'visual-design': 'What visual style should the design follow? Could you share brand assets, preferred colours, or example websites?',
  'content-management': 'Who will maintain and update the menu or product information after launch, and what editing access will they need?',
  'business-workflows': 'Which tasks should the application handle for employees versus customers? Please list the most important workflows and identify what must be included in the first release.',
  'integration-details': 'Which external system should be integrated, and what information needs to move between the systems?',
  'data-management': 'What information must be stored, who should access it, and how long should it be retained?',
  'target-audience': 'Who are the primary user groups, and what should each group be able to view or do?',
  'product-catalogue': 'Which products or categories should be included, and what information should customers see for each item?',
  'online-ordering': 'What steps should customers follow to place an order, and what information must be collected before an order is submitted?',
  'product-pricing': 'How should product prices be displayed, and are there options, sizes, discounts, or variable prices to account for?'
};

function fallbackQuestion(requirement) {
  const title = String(requirement.title || 'this requirement').trim().toLowerCase();
  if (/email recipient|recipient address/.test(title)) {
    return 'Which email address should receive messages submitted through the contact form?';
  }
  if (/budget|cost estimation/.test(title)) {
    return 'Is there a budget range or spending limit the proposed solution should fit within?';
  }
  if (/feature|workflow|functionality|operations/.test(title)) {
    return 'Which tasks should the application handle for employees versus customers? Please list the most important workflows for the first release.';
  }
  return requirement.status === 'MISSING'
    ? `What specific information is needed to complete ${title}, and who will provide it?`
    : `What measurable outcome or example would clarify ${title}?`;
}

function questionForRequirement(requirement, topic) {
  if (topic === 'visual-style') {
    const evidence = String(requirement.evidence || requirement.title || '').toLowerCase();
    if (/\bminimal\b/.test(evidence)) {
      return 'What does “minimal” mean for this project? How restrained should the layout, typography, spacing and navigation be? Please share reference sites if available.';
    }
    if (/\bfast\b/.test(evidence)) {
      return 'What response-time or loading target would you consider fast, and which tasks should feel especially easy for employees and customers? Please share reference apps for the desired modern look.';
    }
    if (/\bmodern\b/.test(evidence)) {
      return 'What visual elements would make the experience feel modern to you? Please share reference sites and preferences for layout, typography, imagery and interaction.';
    }
    if (/\b(simple|easy to use|intuitive)\b/.test(evidence)) {
      return 'Which tasks should feel especially simple for users, and are there example applications or usability expectations we should follow?';
    }
  }
  return QUESTION_BY_KEY[topic] || fallbackQuestion(requirement);
}

export function generateClientQuestions(requirements) {
  const questions = [];
  const seenTopics = new Set();

  for (const requirement of Array.isArray(requirements) ? requirements : []) {
    if (!requirement || !['UNCLEAR', 'MISSING'].includes(requirement.status)) continue;
    const topic = requirementKey(requirement);
    // Multiple unresolved visual-style phrases can require separate questions;
    // other semantic topics are safely grouped to avoid duplicate prompts.
    const seenKey = topic === 'visual-style' ? `${topic}:${String(requirement.evidence || requirement.title).toLowerCase()}` : topic;
    if (seenTopics.has(seenKey)) continue;
    seenTopics.add(seenKey);

    const question = questionForRequirement(requirement, topic);
    questions.push({
      id: `Q${questions.length + 1}`,
      question,
      relatedRequirementIds: [requirement.id]
    });
  }

  return questions;
}

/** Returns true only when an AI-generated question is relevant and actionable. */
export function isQuestionRelevant(question, requirement) {
  const text = String(question || '').trim().toLowerCase();
  const topic = requirementKey(requirement);

  // Reject generic filler even if it repeats a keyword from the requirement.
  if (
    text.length < 35
    || /what specific decision is required|could you clarify what you mean|please clarify this requirement|any other details/i.test(text)
  ) return false;

  const patterns = {
    'payment-method': /payment|pay |pay\?|upi|card|cash|checkout/i,
    'performance': /loading|response time|fast|performance|speed|latency/i,
    'usability': /task|journey|usability|accessibility|easy|employee|customer/i,
    'client-budget': /budget|spending limit|cost/i,
    'email-recipient': /email address|receive|recipient|contact form/i,
    'website-presence': /website|audience|business|site/i,
    'order-workflow': /order|pickup|collection|fulfil|fulfill|slot|confirmation|contact details/i,
    'mobile-experience': /mobile|responsive|device|screen|phone|tablet/i,
    'delivery-timeline': /date|deadline|timeline|when|launch|milestone|finish|complete|duration|schedule|start/i,
    'event-deadline': /date|deadline|calendar|year|event|launch/i,
    'visual-style': /design|style|visual|theme|brand|typography|spacing|layout|reference/i,
    'color-palette': /colour|color|palette|accent|brand/i,
    'visual-design': /design|style|visual|theme|brand|colour|color|example|look|aesthetic/i,
    'content-management': /content|update|maintain|menu|product|manage|edit/i,
    'business-workflows': /workflow|feature|function|task|process|handle|operation|employee|customer|first release/i,
    'integration-details': /integrat|system|api|data exchange|provider/i,
    'data-management': /data|store|retain|record|database/i,
    'target-audience': /audience|user|customer|team|role/i,
    'product-catalogue': /product|catalog|category|menu|item|browse/i,
    'online-ordering': /order|checkout|cart|purchase|pickup|delivery/i,
    'product-pricing': /price|pricing|cost|currency|discount|rate/i
  };

  if (patterns[topic]) return patterns[topic].test(text);
  const terms = String(requirement.title || '').toLowerCase().split(/[^a-z0-9]+/).filter((word) =>
    word.length > 3 && !['requirement', 'specific', 'details', 'implementation'].includes(word)
  );
  return terms.some((word) => text.includes(word));
}

/** Treat vague AI questions as low quality so the deterministic topic question is used. */
export function isQuestionActionable(question) {
  const text = String(question || '').trim();
  return text.length >= 45
    && !/what specific decision is required|could you clarify what you mean|what do you mean by/i.test(text);
}
