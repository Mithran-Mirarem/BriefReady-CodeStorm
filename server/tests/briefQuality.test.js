import test from 'node:test';
import assert from 'node:assert/strict';
import { validateAndEnrichBrief } from '../src/services/briefValidator.js';
import { detectMissingInformation } from '../src/services/gapDetector.js';

const bakeryRequest = 'We run a local bakery called Sweet Crust and need a modern website before Diwali. Customers should browse cakes and pastries, check prices, and place pickup orders. Maybe online payments too, not sure yet. It must look great on phones.';

function bakeryAnalysis() {
  return {
    summary: 'Sweet Crust needs a mobile-friendly bakery website before Diwali.',
    requirements: [
      { id: 'R1', title: 'Modern website design', status: 'UNCLEAR', evidence: 'modern website', reason: 'Modern needs clarification.' },
      { id: 'R2', title: 'Launch before Diwali', status: 'CONFIRMED', evidence: 'before Diwali', reason: 'The deadline is stated.' },
      { id: 'R3', title: 'Browse cakes and pastries', status: 'CONFIRMED', evidence: 'browse cakes and pastries', reason: 'Browsing is requested.' },
      { id: 'R4', title: 'Check prices', status: 'CONFIRMED', evidence: 'check prices', reason: 'Price display is requested.' },
      { id: 'R5', title: 'Place pickup orders', status: 'CONFIRMED', evidence: 'place pickup orders', reason: 'Pickup orders are requested.' },
      { id: 'R6', title: 'Online payments', status: 'UNCLEAR', evidence: 'Maybe online payments too, not sure yet', reason: 'The client is unsure.' },
      { id: 'R7', title: 'Mobile-friendly design', status: 'CONFIRMED', evidence: 'It must look great on phones.', reason: 'Phone support is explicit.' },
      { id: 'R8', title: 'Pickup order implementation details', status: 'MISSING', evidence: null, reason: 'Pickup slots and confirmation details are not specified.' },
      { id: 'R9', title: 'Responsive/mobile requirements', status: 'MISSING', evidence: null, reason: 'No mobile support specified.' },
      { id: 'R10', title: 'Payment method implementation for online orders', status: 'MISSING', evidence: null, reason: 'Payment method not specified.' }
    ],
    clientQuestions: [
      { id: 'Q1', question: 'What specific design elements or style do you envision for the modern website look?', relatedRequirementIds: ['R1'] },
      { id: 'Q2', question: 'Would you like to include online payments for the pickup orders, or pay in-store?', relatedRequirementIds: ['R5', 'R6'] },
      { id: 'Q3', question: 'What specific details should be collected when a customer places a pickup order (e.g., pickup time, contact info)?', relatedRequirementIds: ['R5', 'R8'] },
      { id: 'Q4', question: 'Which devices and screen sizes must the experience support?', relatedRequirementIds: ['R9'] },
      { id: 'Q5', question: 'Which payment methods should customers be able to use?', relatedRequirementIds: ['R10'] }
    ],
    deliverables: [
      { id: 'D1', title: 'Bakery website', done: false },
      { id: 'D2', title: 'Mobile-friendly website design and implementation', done: false },
      { id: 'D3', title: 'Responsive mobile implementation', done: false },
      { id: 'D4', title: 'Confirm payment methods', done: false }
    ]
  };
}

test('bakery: merges equivalent requirements and standardizes IDs', () => {
  const result = validateAndEnrichBrief(bakeryRequest, bakeryAnalysis());
  assert.ok(result.requirements.every((item, index) => item.id === `REQ-${index + 1}`));
  assert.equal(result.requirements.filter((item) => /mobile|responsive|phone/i.test(item.title)).length, 1);
  assert.equal(result.requirements.filter((item) => /payment/i.test(item.title)).length, 1);
  assert.equal(result.requirements.find((item) => /mobile|responsive|phone/i.test(item.title)).status, 'CONFIRMED');
  assert.equal(result.requirements.find((item) => /payment/i.test(item.title)).status, 'UNCLEAR');
  assert.ok(result.requirements.every((item) => item.status !== 'MISSING' || item.evidence === null));
});

test('bakery: does not ask about mobile support already stated by the client', () => {
  const result = validateAndEnrichBrief(bakeryRequest, bakeryAnalysis());
  const mobile = result.requirements.find((item) => /mobile|responsive|phone/i.test(item.title));
  assert.equal(mobile.status, 'CONFIRMED');
  assert.ok(!result.clientQuestions.some((item) => /devices|screen sizes|mobile support/i.test(item.question)));
});

test('bakery: filters unrelated questions and links only unresolved requirements', () => {
  const result = validateAndEnrichBrief(bakeryRequest, bakeryAnalysis());
  const unresolvedIds = new Set(result.requirements.filter((item) => item.status !== 'CONFIRMED').map((item) => item.id));
  assert.ok(result.clientQuestions.every((item) => item.relatedRequirementIds.length > 0));
  assert.ok(result.clientQuestions.every((item) => item.relatedRequirementIds.every((id) => unresolvedIds.has(id))));
  assert.ok(!result.clientQuestions.some((item) => /which devices|screen sizes/i.test(item.question)));
  assert.ok(result.clientQuestions.some((item) => /pickup order|pickup time/i.test(item.question)));
  assert.ok(result.clientQuestions.some((item) => /payment/i.test(item.question)));
});

test('business app: treats a request for cost and completion estimates as confirmed output', () => {
  const request = 'I need an app for my growing business to handle everything better for my team and customers. Something fast, modern, and easy to use. Let me know cost and how soon you can finish.';
  const result = validateAndEnrichBrief(request, {
    summary: 'The client needs an application for the team and customers.',
    requirements: [
      { id: 'R1', title: 'Application for team and customers', status: 'CONFIRMED', evidence: 'I need an app for my growing business to handle everything better for my team and customers.', reason: 'App request is explicit.' },
      { id: 'R2', title: 'Fast, modern, and easy to use design/performance', status: 'UNCLEAR', evidence: 'Something fast, modern, and easy to use.', reason: 'The quality terms are vague.' },
      { id: 'R3', title: 'Cost and timeline estimation', status: 'UNCLEAR', evidence: 'Let me know cost and how soon you can finish.', reason: 'The timing wording is vague.' },
      { id: 'R4', title: 'Specific business features and functionalities', status: 'MISSING', evidence: null, reason: 'Workflows are not stated.' },
      { id: 'R5', title: 'Delivery timeline', status: 'MISSING', evidence: null, reason: 'No exact delivery date.' }
    ],
    clientQuestions: [
      { id: 'Q1', question: 'What specific tasks or workflows do you need the app to handle for your team and customers?', relatedRequirementIds: ['R1', 'R4'] },
      { id: 'Q2', question: 'Could you clarify what performance or design standards you expect for a fast and modern application?', relatedRequirementIds: ['R2'] },
      { id: 'Q3', question: 'What specific delivery date or milestone should the project target?', relatedRequirementIds: ['R3'] },
      { id: 'Q4', question: 'Should orders support delivery, pickup, collection, or more than one fulfilment option?', relatedRequirementIds: ['R5'] }
    ],
    deliverables: []
  });

  const estimate = result.requirements.find((item) => /cost and timeline estimat/i.test(item.title));
  assert.ok(estimate);
  assert.equal(estimate.status, 'CONFIRMED');
  assert.equal(estimate.evidence, 'Let me know cost and how soon you can finish.');
  assert.ok(!result.requirements.some((item) => item.title === 'Delivery timeline'));
  assert.ok(!result.clientQuestions.some((item) => /pickup|delivery|collection/i.test(item.question)));
  assert.ok(result.clientQuestions.some((item) => /workflow|tasks/i.test(item.question)));
  assert.ok(result.deliverables.some((item) => /cost and timeline estimates/i.test(item.title)));
});

test('portfolio: splits visual palette from vague style, preserves timeframe, and covers deployment', () => {
  const request = 'Build a personal portfolio website for a product designer with Home, Work (6 case studies with image galleries and outcomes), About, and a Contact form sending emails to me. Use a minimal white and charcoal theme, mobile responsive, SEO metadata, and launch on Vercel within 3 weeks.';
  const result = validateAndEnrichBrief(request, {
    summary: 'Build a product designer portfolio website with Home, Work, About and Contact.',
    requirements: [
      { id: 'R1', title: 'Home Page', status: 'CONFIRMED', evidence: 'Home', reason: 'Home page requested.' },
      { id: 'R2', title: 'Work Section with Case Studies', status: 'CONFIRMED', evidence: 'Work (6 case studies with image galleries and outcomes)', reason: 'Work section requested.' },
      { id: 'R3', title: 'About Page', status: 'CONFIRMED', evidence: 'About', reason: 'About page requested.' },
      { id: 'R4', title: 'Contact Form Email Integration', status: 'CONFIRMED', evidence: 'a Contact form sending emails to me', reason: 'Contact email workflow requested.' },
      { id: 'R5', title: 'Minimal White and Charcoal Theme', status: 'UNCLEAR', evidence: 'minimal white and charcoal theme', reason: 'Minimal is vague.' },
      { id: 'R6', title: 'Mobile Responsive Design', status: 'CONFIRMED', evidence: 'mobile responsive', reason: 'Responsive support requested.' },
      { id: 'R7', title: 'SEO Metadata', status: 'CONFIRMED', evidence: 'SEO metadata', reason: 'SEO requested.' },
      { id: 'R8', title: 'Vercel Deployment', status: 'CONFIRMED', evidence: 'launch on Vercel', reason: 'Vercel requested.' },
      { id: 'R9', title: '3-Week Deadline', status: 'CONFIRMED', evidence: 'within 3 weeks', reason: 'Deadline stated.' },
      { id: 'R10', title: 'Responsive/mobile requirements', status: 'MISSING', evidence: null, reason: 'No mobile support stated.' }
    ],
    clientQuestions: [
      { id: 'Q1', question: 'Could you specify the exact styling guidelines or brand assets for the minimal white and charcoal theme?', relatedRequirementIds: ['R5'] },
      { id: 'Q2', question: 'Which devices and screen sizes must the experience support?', relatedRequirementIds: ['R10'] }
    ],
    deliverables: [
      { id: 'D1', title: 'Personal Portfolio Website Deployment on Vercel', done: false },
      { id: 'D7', title: 'Define and implement responsive mobile behaviour', done: false },
      { id: 'D9', title: 'Deliver: Vercel Deployment', done: false },
      { id: 'D10', title: 'Deliver: 3-Week Deadline', done: false }
    ]
  });

  assert.equal(result.requirements.filter((item) => /mobile|responsiveness/i.test(item.title)).length, 1);
  assert.equal(result.requirements.filter((item) => /vercel/i.test(item.title)).length, 1);
  assert.equal(result.requirements.filter((item) => /colour palette/i.test(item.title)).length, 1);
  assert.equal(result.requirements.filter((item) => /minimal visual style/i.test(item.title)).length, 1);
  assert.equal(result.requirements.find((item) => /colour palette/i.test(item.title)).status, 'CONFIRMED');
  assert.equal(result.requirements.find((item) => /minimal visual style/i.test(item.title)).status, 'UNCLEAR');
  assert.equal(result.requirements.find((item) => /3.week deadline|delivery timeframe/i.test(item.title)).status, 'CONFIRMED');
  assert.equal(result.requirements.find((item) => /3.week deadline|delivery timeframe/i.test(item.title)).evidence, 'within 3 weeks');
  assert.equal(result.deliverables.filter((item) => /mobile-responsive/i.test(item.title)).length, 1);
  assert.equal(result.deliverables.filter((item) => /vercel/i.test(item.title)).length, 1);
  assert.ok(result.deliverables.some((item) => /vercel.*within 3 weeks/i.test(item.title)));
  assert.ok(!result.deliverables.some((item) => /3.week deadline|launch deadline/i.test(item.title)));
  assert.ok(result.clientQuestions.some((item) => /minimal design|visual style|typography/i.test(item.question)));
  assert.ok(result.summary.includes('within 3 weeks'));
  assert.ok(result.clientQuestions.every((item) => item.relatedRequirementIds.every((id) => result.requirements.some((req) => req.id === id))));
});

test('event deadline stays confirmed while exact calendar date is identified as missing', () => {
  const result = validateAndEnrichBrief(bakeryRequest, bakeryAnalysis());
  const event = result.requirements.find((item) => item.title === 'Launch before Diwali');
  const exactDate = result.requirements.find((item) => /exact calendar launch date/i.test(item.title));
  assert.equal(event.status, 'CONFIRMED');
  assert.equal(event.evidence, 'before Diwali');
  assert.equal(exactDate.status, 'MISSING');
  assert.equal(exactDate.evidence, null);
  assert.ok(result.clientQuestions.some((item) => /calendar launch date|year/i.test(item.question)));
  assert.ok(result.summary.includes('exact calendar date'));
});

test('pickup order implementation details are identified without questioning whether pickup exists', () => {
  const result = validateAndEnrichBrief(bakeryRequest, bakeryAnalysis());
  const pickupDetails = result.requirements.find((item) => /pickup order (?:implementation )?details/i.test(item.title));
  assert.ok(pickupDetails);
  assert.equal(pickupDetails.status, 'MISSING');
  assert.ok(result.clientQuestions.some((item) => /pickup date|time slot|confirmation/i.test(item.question)));
  assert.ok(!result.clientQuestions.some((item) => /should orders support delivery|whether to offer pickup/i.test(item.question)));
});

test('business workflow clarification question is actionable and domain-specific', () => {
  const request = 'I need an app for my growing business to handle everything better for my team and customers. Something fast, modern, and easy to use. Let me know cost and how soon you can finish.';
  const result = validateAndEnrichBrief(request, {
    summary: 'A business application is requested.',
    requirements: [
      { id: 'R1', title: 'Application for team and customers', status: 'CONFIRMED', evidence: 'I need an app for my growing business to handle everything better for my team and customers.', reason: 'Explicit.' },
      { id: 'R2', title: 'Specific functional features', status: 'MISSING', evidence: null, reason: 'Feature list absent.' }
    ],
    clientQuestions: [
      { id: 'Q1', question: 'What specific decision is required for specific functional features?', relatedRequirementIds: ['R2'] }
    ],
    deliverables: []
  });
  assert.ok(result.clientQuestions.some((item) => /tasks should the application handle|workflows/i.test(item.question)));
  assert.ok(!result.clientQuestions.some((item) => /what specific decision is required/i.test(item.question)));
});

test('gap detector recognises "phones" as an explicit mobile requirement', () => {
  const gaps = detectMissingInformation('Build a bakery website. It must look great on phones.');
  assert.ok(!gaps.some((item) => /mobile/i.test(item.title)));
});

test('bakery live-output regression: promotes website identity, merges pre-Diwali aliases and asks for exact date', () => {
  const result = validateAndEnrichBrief(bakeryRequest, {
    ...bakeryAnalysis(),
    requirements: [
      ...bakeryAnalysis().requirements,
      { id: 'R11', title: 'Pre-Diwali launch deadline', status: 'CONFIRMED', evidence: 'before Diwali', reason: 'Event deadline stated.' },
      { id: 'R12', title: 'Delivery timeframe', status: 'CONFIRMED', evidence: 'before Diwali', reason: 'AI grouped the event deadline under a generic timeframe.' },
      { id: 'R13', title: 'Local bakery website for Sweet Crust', status: 'UNCLEAR', evidence: 'We run a local bakery called Sweet Crust and need a modern website', reason: 'The sentence contains the word modern.' }
    ]
  });

  assert.equal(result.requirements.filter((item) => /diwali/i.test(item.title)).length, 1);
  assert.equal(result.requirements.find((item) => /diwali/i.test(item.title)).status, 'CONFIRMED');
  assert.equal(result.requirements.find((item) => /local bakery website/i.test(item.title)).status, 'CONFIRMED');
  assert.ok(result.requirements.some((item) => /exact calendar launch date/i.test(item.title) && item.status === 'MISSING'));
  assert.ok(!result.clientQuestions.some((item) => /website or primary audience/i.test(item.question)));
  assert.ok(result.clientQuestions.some((item) => /exact calendar launch date/i.test(item.question)));
  assert.ok(result.deliverables.some((item) => /exact calendar launch date/i.test(item.title)));
});

test('business app live-output regression: suppresses false budget gap and asks actionable scope questions', () => {
  const request = 'I need an app for my growing business to handle everything better for my team and customers. Something fast, modern, and easy to use. Let me know cost and how soon you can finish.';
  const estimateEvidence = 'Let me know cost and how soon you can finish.';
  const result = validateAndEnrichBrief(request, {
    summary: 'The client needs an app for team and customer operations.',
    requirements: [
      { id: 'R1', title: 'Business application for team and customers', status: 'CONFIRMED', evidence: 'I need an app for my growing business to handle everything better for my team and customers.', reason: 'Explicit.' },
      { id: 'R2', title: 'Application performance requirement', status: 'UNCLEAR', evidence: 'fast', reason: 'No measurable performance target.' },
      { id: 'R3', title: 'Visual style requirement', status: 'UNCLEAR', evidence: 'modern', reason: 'Visual direction is vague.' },
      { id: 'R4', title: 'Usability requirement', status: 'UNCLEAR', evidence: 'easy to use', reason: 'Usability is subjective.' },
      { id: 'R5', title: 'Project cost and timeline estimate', status: 'CONFIRMED', evidence: estimateEvidence, reason: 'Estimate requested.' },
      { id: 'R6', title: 'Specific functional features', status: 'MISSING', evidence: null, reason: 'Workflows unspecified.' },
      { id: 'R7', title: 'Cost estimation', status: 'MISSING', evidence: null, reason: 'No budget stated.' }
    ],
    clientQuestions: [],
    deliverables: []
  });

  assert.equal(result.requirements.filter((item) => /budget|cost estimation/i.test(item.title)).length, 0);
  assert.equal(result.requirements.find((item) => /project cost and timeline estimate/i.test(item.title)).status, 'CONFIRMED');
  assert.ok(result.clientQuestions.some((item) => /loading or response.time target/i.test(item.question)));
  assert.ok(result.clientQuestions.some((item) => /visual elements.*modern/i.test(item.question)));
  assert.ok(result.clientQuestions.some((item) => /main user journeys/i.test(item.question)));
  assert.ok(result.clientQuestions.some((item) => /tasks should the application handle/i.test(item.question)));
  assert.ok(!result.clientQuestions.some((item) => /budget range|spending limit/i.test(item.question)));
  assert.ok(result.deliverables.some((item) => /project cost and timeline estimates/i.test(item.title)));
  assert.ok(/(?:cost estimate and an estimated completion time|estimate both the project cost and completion time)/i.test(result.summary));
});

test('portfolio live-output regression: creates atomic page requirements and preserves six-case-study details', () => {
  const request = 'Build a personal portfolio website for a product designer with Home, Work (6 case studies with image galleries and outcomes), About, and a Contact form sending emails to me. Use a minimal white and charcoal theme, mobile responsive, SEO metadata, and launch on Vercel within 3 weeks.';
  const result = validateAndEnrichBrief(request, {
    summary: 'Build a personal portfolio website for a product designer featuring Home, Work, About and Contact pages, with a white and charcoal theme, mobile support, SEO and Vercel deployment.',
    requirements: [
      { id: 'R1', title: 'Personal portfolio website structure', status: 'CONFIRMED', evidence: 'Build a personal portfolio website for a product designer with Home, Work (6 case studies with image galleries and outcomes), About, and a Contact form sending emails to me.', reason: 'Structure requested.' },
      { id: 'R2', title: 'White and charcoal color theme', status: 'CONFIRMED', evidence: 'white and charcoal theme', reason: 'Palette specified.' },
      { id: 'R3', title: 'Minimal visual style direction', status: 'UNCLEAR', evidence: 'minimal', reason: 'Style requires clarification.' },
      { id: 'R4', title: 'Mobile responsive design', status: 'CONFIRMED', evidence: 'mobile responsive', reason: 'Responsive support requested.' },
      { id: 'R5', title: 'SEO metadata', status: 'CONFIRMED', evidence: 'SEO metadata', reason: 'SEO requested.' },
      { id: 'R6', title: 'Vercel deployment', status: 'CONFIRMED', evidence: 'launch on Vercel', reason: 'Platform requested.' },
      { id: 'R7', title: 'Three-week delivery timeframe', status: 'CONFIRMED', evidence: 'within 3 weeks', reason: 'Timeframe stated.' },
      { id: 'R8', title: 'Contact form with email delivery', status: 'CONFIRMED', evidence: 'Contact form sending emails to me', reason: 'Email workflow requested.' }
    ],
    clientQuestions: [],
    deliverables: []
  });

  assert.ok(!result.requirements.some((item) => /portfolio website structure/i.test(item.title)));
  assert.ok(result.requirements.some((item) => item.title === 'Home page' && item.status === 'CONFIRMED'));
  assert.ok(result.requirements.some((item) => /Work section with 6 case studies/i.test(item.title) && item.status === 'CONFIRMED'));
  assert.ok(result.requirements.some((item) => item.title === 'About page' && item.status === 'CONFIRMED'));
  assert.ok(result.requirements.some((item) => /Contact form with email delivery/i.test(item.title) && item.status === 'CONFIRMED'));
  assert.ok(result.requirements.some((item) => /contact form recipient email address/i.test(item.title) && item.status === 'MISSING'));
  assert.ok(result.clientQuestions.some((item) => /which email address should receive messages/i.test(item.question)));
  assert.ok(result.deliverables.some((item) => /six case studies, image galleries and outcomes/i.test(item.title)));
  assert.ok(result.deliverables.some((item) => /recipient email address/i.test(item.title)));
  assert.ok(result.deliverables.some((item) => /vercel.*within 3 weeks/i.test(item.title)));
  assert.ok(result.summary.includes('six case studies with image galleries and outcomes'));
  assert.ok(result.summary.includes('within 3 weeks'));
});


test('portfolio alias regression: merges Home section and Home page and omits umbrella checklist item', () => {
  const request = 'Build a personal portfolio website for a product designer with Home, Work (6 case studies with image galleries and outcomes), About, and a Contact form sending emails to me. Use a minimal white and charcoal theme, mobile responsive, SEO metadata, and launch on Vercel within 3 weeks.';
  const result = validateAndEnrichBrief(request, {
    summary: 'Build a personal portfolio website for a product designer.',
    requirements: [
      { id: 'R1', title: 'Personal portfolio website for a product designer', status: 'CONFIRMED', evidence: 'Build a personal portfolio website for a product designer', reason: 'Project requested.' },
      { id: 'R2', title: 'Home section', status: 'CONFIRMED', evidence: 'Home', reason: 'Home section requested.' },
      { id: 'R3', title: 'Home page', status: 'CONFIRMED', evidence: 'Home', reason: 'Home page requested.' },
      { id: 'R4', title: 'Work section with 6 case studies, image galleries, and outcomes', status: 'CONFIRMED', evidence: 'Work (6 case studies with image galleries and outcomes)', reason: 'Work section requested.' },
      { id: 'R5', title: 'About section', status: 'CONFIRMED', evidence: 'About', reason: 'About requested.' },
      { id: 'R6', title: 'Contact form sending emails', status: 'CONFIRMED', evidence: 'Contact form sending emails to me', reason: 'Contact requested.' }
    ],
    clientQuestions: [],
    deliverables: []
  });

  assert.equal(result.requirements.filter((item) => /\bhome (?:page|section)\b/i.test(item.title)).length, 1);
  assert.equal(result.requirements.find((item) => /\bhome (?:page|section)\b/i.test(item.title)).title, 'Home page');
  assert.ok(!result.requirements.some((item) => /personal portfolio website for a product designer/i.test(item.title)));
  assert.equal(result.deliverables.filter((item) => /home page/i.test(item.title)).length, 1);
  assert.ok(!result.deliverables.some((item) => /personal portfolio website for a product designer/i.test(item.title)));
});


test('event-date aliases merge into one missing calendar-date requirement and one question/deliverable', () => {
  const result = validateAndEnrichBrief(bakeryRequest, {
    ...bakeryAnalysis(),
    requirements: [
      ...bakeryAnalysis().requirements,
      { id: 'R20', title: 'Exact calendar launch date', status: 'MISSING', evidence: null, reason: 'The calendar date is not specified.' },
      { id: 'R21', title: 'Exact Diwali Date', status: 'MISSING', evidence: null, reason: 'An exact Diwali date is needed for scheduling.' }
    ]
  });

  const dateGaps = result.requirements.filter((item) => /exact.*date|calendar.*date/i.test(item.title));
  assert.equal(dateGaps.length, 1);
  assert.equal(dateGaps[0].title, 'Exact calendar launch date');
  assert.equal(dateGaps[0].status, 'MISSING');
  assert.equal(result.clientQuestions.filter((item) => /calendar launch date|exact.*year/i.test(item.question)).length, 1);
  assert.equal(result.deliverables.filter((item) => /exact calendar launch date/i.test(item.title)).length, 1);
});

test('business summary explicitly preserves the requested cost and completion-time estimates', () => {
  const request = 'I need an app for my growing business to handle everything better for my team and customers. Something fast, modern, and easy to use. Let me know cost and how soon you can finish.';
  const result = validateAndEnrichBrief(request, {
    summary: 'The client requires an application to support a growing business for internal team operations and customer interactions, emphasizing performance, modern design, and usability, along with a cost estimate and timeline.',
    requirements: [
      { id: 'R1', title: 'Business application for team and customers', status: 'CONFIRMED', evidence: 'I need an app for my growing business to handle everything better for my team and customers.', reason: 'Explicit request.' },
      { id: 'R2', title: 'Fast performance', status: 'UNCLEAR', evidence: 'fast', reason: 'No metric.' },
      { id: 'R3', title: 'Modern design', status: 'UNCLEAR', evidence: 'modern', reason: 'No visual specification.' },
      { id: 'R4', title: 'Easy to use', status: 'UNCLEAR', evidence: 'easy to use', reason: 'No workflow details.' },
      { id: 'R5', title: 'Specific application features and scope', status: 'MISSING', evidence: null, reason: 'Features not listed.' },
      { id: 'R6', title: 'Project cost and timeline estimate', status: 'CONFIRMED', evidence: 'Let me know cost and how soon you can finish.', reason: 'Estimate requested.' }
    ]
  });

  assert.match(result.summary, /estimate both the project cost and completion time/i);
  assert.match(result.summary, /not a stated client budget or a fixed delivery deadline/i);
  assert.ok(result.requirements.some((item) => item.title === 'Project cost and timeline estimate' && item.status === 'CONFIRMED'));
});
