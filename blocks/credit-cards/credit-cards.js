/*
 * Credit Cards block
 *
 * Renders an overview of the SecurBank credit cards, one tile per card, each
 * linking to its detail page. The data is not authored on the
 * page: it is read at runtime from an AEM Publish GraphQL persisted query, so
 * the same Content Fragments can be reused by other channels.
 *
 * The block has no authorable fields. Authors only place it in a section.
 */

// Persisted query on AEM Publish (anonymous GET). Environment specific: update
// the host when pointing the site at a different AEM environment. The publish
// dispatcher only sends CORS headers to this site's aem.page / aem.live origins.
const PUBLISH_ORIGIN = 'https://publish-p247510-e2429245.adobeaemcloud.com';
const ENDPOINT = `${PUBLISH_ORIGIN}/graphql/execute.json/securbank-demo/credit-cards`;

// Detail pages are generated from the same Content Fragments by the
// Content Fragment overlay (json2html) and published under this path.
const DETAIL_PATH = '/credit-cards/';

// Only lowercase letters, digits and single hyphens are accepted as a slug.
// Anything else (slashes, dots, schemes, ...) never becomes a link.
const SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

// Give up on the request after this long and show the error message instead.
const TIMEOUT_MS = 10000;

// Amounts and points are formatted for Australian English. GraphQL returns
// the numbers as floats (299.0), so fraction digits are dropped.
const feeFormat = new Intl.NumberFormat('en-AU', {
  style: 'currency',
  currency: 'AUD',
  maximumFractionDigits: 0,
});
const pointsFormat = new Intl.NumberFormat('en-AU', { maximumFractionDigits: 0 });

/**
 * Checks for a real, finite number. 0 is valid (a card with no annual fee),
 * so truthiness checks must not be used for the numeric fields.
 * @param {*} value The value to check
 * @returns {boolean} True if the value is a finite number
 */
function isNumber(value) {
  return typeof value === 'number' && Number.isFinite(value);
}

/**
 * Creates an element. Text is always set through textContent, never as HTML,
 * so content coming from the API cannot inject markup.
 * @param {string} tag The tag name
 * @param {string} [className] Optional class name
 * @param {string} [text] Optional text content
 * @returns {HTMLElement} The new element
 */
function createElement(tag, className, text) {
  const el = document.createElement(tag);
  if (className) el.className = className;
  if (text !== undefined) el.textContent = text;
  return el;
}

/**
 * Replaces the block content with a single status or error message.
 * @param {Element} block The block element
 * @param {string} text The message to show
 * @param {boolean} [isError] True to announce the message as an alert
 */
function showMessage(block, text, isError = false) {
  const message = createElement('p', 'credit-cards-message', text);
  message.setAttribute('role', isError ? 'alert' : 'status');
  if (isError) message.classList.add('credit-cards-error');
  block.replaceChildren(message);
}

/**
 * Loads the credit cards from the persisted query.
 * Throws on network failure, timeout, a non-2xx status, GraphQL errors
 * (which are returned with HTTP 200) or an unexpected response shape.
 * @returns {Promise<object[]>} The list of credit card items
 */
async function fetchCards() {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
  try {
    const response = await fetch(ENDPOINT, { signal: controller.signal });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    const json = await response.json();
    if (Array.isArray(json.errors) && json.errors.length > 0) {
      throw new Error(`GraphQL: ${json.errors[0].message || 'unknown error'}`);
    }
    const items = json.data?.creditCardList?.items;
    if (!Array.isArray(items)) throw new Error('Unexpected response shape');
    return items;
  } finally {
    clearTimeout(timer);
  }
}

/**
 * Creates one label/value row of a card's description list.
 * @param {string} label The label, e.g. "Annual fee"
 * @param {string} value The formatted value
 * @returns {HTMLElement} The row element
 */
function createDetail(label, value) {
  const row = createElement('div', 'credit-cards-detail');
  row.append(createElement('dt', null, label), createElement('dd', null, value));
  return row;
}

/**
 * Returns the URL of the card image, or null when there is none.
 * The image is a DAM asset referenced by the Content Fragment, so the same
 * asset can be reused by other pages and channels. Only https URLs on the
 * AEM Publish host are accepted.
 * @param {object} item A credit card item from the GraphQL response
 * @returns {string|null} The image URL
 */
function getImageUrl(item) {
  // _publishUrl is the field name defined by the AEM GraphQL API.
  // eslint-disable-next-line no-underscore-dangle
  const value = item.image?._publishUrl;
  if (typeof value !== 'string') return null;
  try {
    const url = new URL(value);
    return url.origin === PUBLISH_ORIGIN ? url.href : null;
  } catch (e) {
    return null;
  }
}

/**
 * Creates the list item for one credit card: image, name, summary, the key
 * numbers and a link to the detail page. The link is stretched over the whole
 * card with CSS, so the card can be clicked anywhere.
 * @param {object} item A credit card item from the GraphQL response
 * @returns {HTMLElement} The card element
 */
function createCard(item) {
  const card = createElement('li', 'credit-cards-card');

  const imageUrl = getImageUrl(item);
  if (imageUrl) {
    const image = createElement('img');
    image.src = imageUrl;
    // Decorative: the product name is in the heading right below.
    image.alt = '';
    image.loading = 'lazy';
    image.width = 1200;
    image.height = 750;
    const media = createElement('div', 'credit-cards-image');
    media.append(image);
    card.append(media);
  }

  const body = createElement('div', 'credit-cards-body');
  body.append(createElement('h3', null, item.productName || 'Credit card'));
  if (item.summary) body.append(createElement('p', 'credit-cards-summary', item.summary));

  // Missing or non-numeric values are left out rather than shown as "NaN".
  const details = createElement('dl');
  if (isNumber(item.annualFee)) {
    details.append(createDetail('Annual fee', feeFormat.format(item.annualFee)));
  }
  if (isNumber(item.bonusPoints)) {
    details.append(createDetail('Bonus points', pointsFormat.format(item.bonusPoints)));
  }
  if (details.children.length > 0) body.append(details);

  // Link to the detail page only when the slug is safe to put in a URL.
  if (typeof item.slug === 'string' && SLUG_PATTERN.test(item.slug)) {
    const link = createElement('a', 'button primary', 'View details');
    link.href = `${DETAIL_PATH}${item.slug}`;
    link.setAttribute('aria-label', `View details for ${item.productName || item.slug}`);
    const container = createElement('p', 'button-container');
    container.append(link);
    body.append(container);
    card.classList.add('credit-cards-linked');
  }
  card.append(body);
  return card;
}

/**
 * Loads and decorates the block.
 * @param {Element} block The block element
 */
export default async function decorate(block) {
  // Loading state, shown until the request settles.
  block.setAttribute('aria-busy', 'true');
  showMessage(block, 'Loading credit cards…');

  try {
    const items = await fetchCards();
    if (items.length === 0) {
      showMessage(block, 'No credit cards are available right now.');
    } else {
      const list = createElement('ul', 'credit-cards-list');
      list.append(...items.map(createCard));
      block.replaceChildren(list);
    }
  } catch (error) {
    // Keep the technical reason in the console; visitors get a plain message.
    // eslint-disable-next-line no-console
    console.error('credit-cards: failed to load', error);
    showMessage(block, 'We could not load credit cards. Please try again later.', true);
  } finally {
    block.removeAttribute('aria-busy');
  }
}
