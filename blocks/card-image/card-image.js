/*
 * Card Image block
 *
 * Used by the credit card detail pages, which are generated from Content
 * Fragments (see cf-templates/credit-card.html). The template outputs a link
 * to the card image in AEM Assets; this block turns that link into the image.
 * The image is loaded by the browser straight from AEM Publish, so the detail
 * page shows the same DAM asset as the overview on the homepage.
 */

// Only images on this AEM Publish host are shown.
const PUBLISH_ORIGIN = 'https://publish-p247510-e2429245.adobeaemcloud.com';

export default function decorate(block) {
  const link = block.querySelector('a[href]');
  let url = null;
  try {
    url = link ? new URL(link.href) : null;
  } catch (e) {
    url = null;
  }

  // No link, or a link to somewhere else: show nothing rather than a broken image.
  if (!url || url.origin !== PUBLISH_ORIGIN) {
    block.remove();
    return;
  }

  const image = document.createElement('img');
  image.src = url.href;
  // The link text written by the template is the text alternative.
  image.alt = link.textContent.trim();
  image.width = 1200;
  image.height = 750;
  block.replaceChildren(image);
}
