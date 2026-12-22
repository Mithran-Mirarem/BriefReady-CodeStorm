import { normalizeText } from './evidenceValidator.js';

function hasAny(text, terms) {
  return terms.some((term) => text.includes(normalizeText(term)));
}

function hasExplicitMobileIntent(originalRequest) {
  return /\b(responsive|mobile[ -]friendly|mobile[ -]responsive|phones?|smartphones?|tablets?)\b/i.test(originalRequest);
}

function isEstimateRequest(originalRequest) {
  const sentences = originalRequest.match(/[^.!?\n]+[.!?]?/g) ?? [originalRequest];
  return sentences.some((sentence) =>
    /\b(let me know|please (?:provide|share|give|tell me)|could you (?:provide|share)|give me an? estimate|quote me)\b/i.test(sentence)
    && /\b(cost|price|how soon|how long|timeline|duration|finish|complete)\b/i.test(sentence)
  );
}

/** Adds only high-value gaps related to project types/features actually mentioned. */
export function detectMissingInformation(originalRequest) {
  const text = normalizeText(originalRequest);
  const missing = [];
  const seen = new Set();
  const add = (title, reason) => {
    const key = title.toLowerCase();
    if (seen.has(key)) return;
    seen.add(key);
    missing.push({ title, status: 'MISSING', evidence: null, reason });
  };

  const hasOrders = hasAny(text, ['online orders', 'online ordering', 'orders', 'ordering', 'checkout', 'order']);
  const isCommerce = hasAny(text, ['bakery', 'restaurant', 'shop', 'store', 'ecommerce', 'e commerce', 'product sales', 'online orders']);
  if (hasOrders && isCommerce) {
    if (!hasAny(text, ['payment', 'cash', 'card', 'upi', 'paypal', 'stripe', 'razorpay', 'pay on delivery'])) {
      add('Payment method', 'The client requested an ordering flow but did not specify how customers should pay.');
    }
    if (!hasAny(text, ['delivery', 'pickup', 'pick up', 'collection', 'shipping', 'self collect'])) {
      add('Order fulfilment', 'The client requested orders but did not specify pickup, collection, or delivery arrangements.');
    }
  }

  // A pickup option can be confirmed while its operational details remain
  // missing. Do not ask whether pickup exists; ask how pickup orders work.
  const hasPickup = hasAny(text, ['pickup', 'pick up', 'collection', 'self collect']);
  const hasPickupDetails = hasAny(text, [
    'pickup time', 'pick up time', 'collection time', 'time slot', 'time slots',
    'pickup slot', 'pickup slots', 'order confirmation', 'confirmation message',
    'customer contact details', 'contact number', 'phone number', 'order notification'
  ]);
  if (hasOrders && isCommerce && hasPickup && !hasPickupDetails) {
    add(
      'Pickup order details',
      'Pickup ordering is requested, but the request does not define pickup time selection, customer details, or order confirmation handling.'
    );
  }

  const asksForManagement = hasAny(text, ['manage users', 'manage orders', 'manage inventory', 'admin panel', 'admin dashboard', 'staff portal', 'employee portal', 'management system']);
  if (asksForManagement && !hasAny(text, ['role', 'roles', 'permission', 'permissions', 'admin login', 'staff login', 'authentication'])) {
    add('User roles and permissions', 'The requested management functionality does not identify who can access it or what each user can do.');
  }

  const hasEditableBusinessContent = hasAny(text, ['menu', 'product listing', 'products', 'services list', 'catalogue', 'catalog']);
  if (isCommerce && hasEditableBusinessContent && !hasAny(text, ['admin panel', 'admin dashboard', 'content management', 'cms', 'update the menu', 'edit the menu', 'manage the menu', 'manage products'])) {
    add('Content ownership and updates', 'The request includes business content, but does not say who will maintain or update it after launch.');
  }

  const asksForDataManagement = hasAny(text, ['save customer', 'customer records', 'order history', 'inventory', 'manage records', 'store data', 'database', 'track orders']);
  if (asksForDataManagement && !hasAny(text, ['database', 'storage', 'store data', 'retain data'])) {
    add('Data storage and retention', 'The request refers to records or tracking but does not specify how the data should be stored or retained.');
  }

  const isWebsite = hasAny(text, ['website', 'web application', 'web app', 'online portal']);
  if (isWebsite && !hasExplicitMobileIntent(originalRequest)) {
    add('Responsive/mobile requirements', 'The client did not specify whether the website must adapt to mobile and tablet devices.');
  }

  const urgency = hasAny(text, ['asap', 'as soon as possible', 'soon', 'urgent', 'quickly', 'immediately']);
  const hasConcreteTimeline = /\b(within\s+\d+\s+(day|days|week|weeks|month|months)|before\s+[a-z][a-z -]*|by\s+(\d{1,2}[\/. -]\d{1,2}|\w+\s+\d{1,2})|on\s+(\d{1,2}[\/. -]\d{1,2}|\w+\s+\d{1,2}))\b/i.test(originalRequest);
  if (urgency && !hasConcreteTimeline && !isEstimateRequest(originalRequest)) {
    add('Delivery timeline', 'The request communicates urgency but does not include a specific delivery date or duration.');
  }

  const mentionsIntegrations = hasAny(text, ['integrate with', 'integration with', 'connect to', 'sync with', 'third party api']);
  if (mentionsIntegrations && !hasAny(text, ['api endpoint', 'webhook', 'oauth', 'api documentation'])) {
    add('Integration details', 'An external integration is requested, but the systems, access method, and data exchanged are not fully specified.');
  }

  const hasMultiUserContext = hasAny(text, ['multiple users', 'customers and staff', 'customer and admin', 'team members', 'employees', 'different roles']);
  if (hasMultiUserContext && !hasAny(text, ['role', 'roles', 'permission', 'permissions', 'admin', 'staff'])) {
    add('User roles and access', 'Multiple user groups are mentioned but their access and permissions are not defined.');
  }

  return missing;
}
