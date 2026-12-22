import { requirementKey, normalizeLabel } from './requirementIdentity.js';

function checklistTitle(requirement, originalRequest = '') {
  const title = String(requirement.title || '').trim();
  const status = requirement.status;
  const key = requirementKey(requirement);
  const durationMatch = originalRequest.match(/\bwithin\s+\d+\s+(?:business\s+)?(?:days?|weeks?|months?)\b/i);
  const timeframeSuffix = durationMatch ? ` within ${durationMatch[0].replace(/^within\s+/i, '')}` : '';

  // A portfolio project label is context; section/workflow deliverables are
  // listed separately, so do not create a duplicate umbrella checklist item.
  if (key === 'portfolio-structure') return null;

  if (key === 'page-home' || key === 'page-about') {
    return key === 'page-home' ? 'Build the Home page' : 'Build the About page';
  }
  if (key === 'page-work' && /\b(6|six) case studies\b/i.test(title)) {
    return 'Build the Work section with six case studies, image galleries and outcomes';
  }
  if (key === 'product-catalogue' && /cakes|pastries/i.test(title)) {
    return 'Build the cakes and pastries browsing catalogue';
  }
  if (key === 'online-ordering' && /pickup/i.test(title)) {
    return 'Implement pickup ordering functionality';
  }

  const titles = {
    'estimate-request': 'Prepare the requested project cost and timeline estimates',
    'email-recipient': 'Confirm the recipient email address for contact form submissions',
    'client-budget': 'Confirm the available project budget or spending limit',
    'website-presence': 'Build the requested bakery website',
    'payment-method': status === 'UNCLEAR'
      ? 'Confirm whether online payments are in scope and which methods to support'
      : 'Define and implement the accepted payment methods',
    'order-workflow': 'Define the pickup order details and fulfilment workflow',
    'mobile-experience': 'Implement mobile-responsive layouts and behaviour',
    'delivery-timeline': status === 'MISSING'
      ? 'Agree the exact calendar launch date and project milestones'
      : null,
    'event-deadline': null,
    'visual-style': 'Confirm the visual style, layout direction and reference examples',
    'usability': 'Define the main user journeys and usability expectations',
    'color-palette': 'Apply the requested white and charcoal colour palette',
    'visual-design': 'Agree the visual design direction',
    'content-management': 'Define who maintains and updates the business content',
    'business-workflows': 'Define the required business workflows and application features',
    'integration-details': 'Confirm the external integration and data exchange requirements',
    'data-management': 'Define the data storage and retention approach',
    'target-audience': 'Confirm user groups and their needs',
    'product-catalogue': 'Build the product browsing and catalogue experience',
    'product-pricing': 'Display product prices clearly',
    'online-ordering': 'Implement the online ordering workflow',
    'page-home': 'Build the Home page',
    'page-about': 'Build the About page',
    'page-work': 'Build the Work section with case studies and image galleries',
    'contact-workflow': 'Implement the contact form and email workflow',
    'seo': 'Implement SEO metadata',
    'deployment-vercel': `Deploy the website to Vercel${timeframeSuffix}`
  };

  // A confirmed deadline is a constraint, not a standalone piece of work.
  if (key === 'delivery-timeline' && status === 'CONFIRMED') return null;
  if (Object.prototype.hasOwnProperty.call(titles, key)) return titles[key];

  return status === 'CONFIRMED'
    ? `Deliver: ${title}`
    : `Clarify and finalize: ${title}`;
}

export function generateDeliverables(requirements, originalRequest = '') {
  const seen = new Set();
  const deliverables = [];

  for (const requirement of Array.isArray(requirements) ? requirements : []) {
    if (!requirement || typeof requirement.title !== 'string' || !requirement.title.trim()) continue;
    const title = checklistTitle(requirement, originalRequest);
    if (!title) continue;

    const key = requirementKey(requirement);
    const dedupeKey = key.startsWith('title:') ? normalizeLabel(title) : key;
    if (seen.has(dedupeKey)) continue;
    seen.add(dedupeKey);
    deliverables.push({ id: `D${deliverables.length + 1}`, title, done: false });
  }

  return deliverables;
}
