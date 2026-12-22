/**
 * Shared semantic identity helpers used by requirement, question and checklist
 * normalization. Keep high-confidence topics separate so deadlines, estimates,
 * budgets, style, performance and usability do not collapse together.
 */

export function normalizeLabel(value) {
  return String(value ?? '')
    .toLowerCase()
    .replace(/&/g, ' and ')
    .replace(/[^a-z0-9]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function requirementKey(requirement) {
  const title = normalizeLabel(requirement?.title);

  // Timeline and deployment are different things. Check specific date/event
  // variants before broad website/deployment labels.
  if (/\b(?:pre diwali|before diwali|diwali launch|launch before diwali|before christmas|pre christmas|before eid|before easter|before thanksgiving|before new year|event based deadline|event deadline|before the next semester|next semester deadline)\b/.test(title)) {
    return 'event-deadline';
  }
  // All phrasings for the missing calendar date of an event deadline must
  // collapse into one semantic requirement. Gemini may call the same gap
  // "Exact calendar launch date" and "Exact Diwali Date" in one response.
  if (/\b(?:exact\s+(?:(?:calendar|launch|delivery|diwali|event)\s+){0,2}date|calendar launch date|delivery timeline|project timeline|target date|launch date|delivery date|timeframe|time frame|completion date|deadline|within \d+ (?:business )?(?:days?|weeks?|months?))\b/.test(title)) {
    return 'delivery-timeline';
  }
  if (/\b(vercel|deployment on vercel|deploy to vercel)\b/.test(title)) return 'deployment-vercel';

  if (/\b(client budget|available budget|budget range|budget limit|budget amount|cost estimation|cost estimate|pricing estimate|pricing structure|budget)\b/.test(title)) {
    return 'client-budget';
  }
  if (/\b(cost and timeline|timeline and cost|cost and delivery estimate|project cost and timeline estimate|project estimate|estimate request|requested estimate|quote request)\b/.test(title)) {
    return 'estimate-request';
  }

  if (/\b(white and charcoal|charcoal and white|black and white|white and black|colour palette|color palette|colour scheme|color scheme)\b/.test(title)) {
    return 'color-palette';
  }
  if (/\b(performance requirement|application performance|performance|response time|loading speed|fast application|fast performance|speed target)\b/.test(title)) {
    return 'performance';
  }
  if (/\b(usability requirement|application usability|usability|easy to use|user friendly|user friendliness|intuitive|user experience|ux requirement)\b/.test(title)) {
    return 'usability';
  }
  if (/\b(minimal|modern|simple|clean|professional|elegant|bold|visual style|design style|aesthetic)\b/.test(title)) {
    return 'visual-style';
  }

  if (/\b(payment|payments|payment method|payment methods|online payment|checkout payment)\b/.test(title)) return 'payment-method';
  if (/\b(recipient email|email recipient|recipient address|destination email|receiving email|email address for (?:the )?contact form|contact form (?:recipient )?email address)\b/.test(title)) {
    return 'email-recipient';
  }
  if (/\b(responsive|responsiveness|mobile friendly|mobile responsive|mobile responsiveness|mobile requirements|phone|phones|smartphone|tablet|screen size)\b/.test(title)) {
    return 'mobile-experience';
  }
  if (/\b(order fulfilment|order fulfillment|fulfilment|fulfillment|order workflow|order handling|pickup order details|pickup order implementation|order implementation details|pickup ordering details)\b/.test(title)) {
    return 'order-workflow';
  }
  if (/\b(content ownership|content updates|content management|menu updates|product information updates|content maintenance)\b/.test(title)) {
    return 'content-management';
  }
  if (/\b(specific business features|specific functional features|functional features|business workflows|features and functionalities|specific features and functionalities|business functionalities)\b/.test(title)) {
    return 'business-workflows';
  }
  if (/\b(visual design|design direction|styling|theme|brand style|design system)\b/.test(title)) return 'visual-design';

  // A top-level portfolio project label is context, not a separate atomic
  // requirement. The explicitly named Home/Work/About/Contact sections below
  // carry the actionable scope.
  if (/\b(?:personal\s+)?portfolio\s+(?:website|site)(?:\s+structure)?(?:\s+for\b|\s+with\b|$)/.test(title)
      || /\b(personal portfolio website structure|portfolio website structure|portfolio site structure)\b/.test(title)) {
    return 'portfolio-structure';
  }
  // Home section and Home page are semantic aliases for the same requirement.
  if (/\b(home (?:page|section)|homepage)\b/.test(title)) return 'page-home';
  if (/\b(about page|about section)\b/.test(title)) return 'page-about';
  if (/\b(work section|case studies|portfolio gallery)\b/.test(title)) return 'page-work';
  if (/\b(contact form|contact email|email integration|contact workflow)\b/.test(title)) return 'contact-workflow';
  if (/\b(seo metadata|search engine optimization|seo)\b/.test(title)) return 'seo';
  if (/\b(product catalogue|product catalog|product browsing|catalogue browsing|catalog browsing|browse products|browse cakes|browse pastries|menu feature)\b/.test(title)) return 'product-catalogue';
  if (/\b(price|pricing|check prices)\b/.test(title)) return 'product-pricing';
  if (/\b(online ordering|online orders|place orders|place pickup orders|order placement|ordering functionality)\b/.test(title)) return 'online-ordering';
  if (/\b(website for sweet crust|local bakery website|bakery website|business website|website presence|website creation|website build)\b/.test(title)) return 'website-presence';
  if (/\b(integration details|third party integration|external integration)\b/.test(title)) return 'integration-details';
  if (/\b(data storage|data retention|database selection|data management)\b/.test(title)) return 'data-management';
  if (/\b(target audience|user group|target users|primary users)\b/.test(title)) return 'target-audience';

  return `title:${title || 'untitled'}`;
}

export function questionTopic(requirement) {
  return requirementKey(requirement);
}
