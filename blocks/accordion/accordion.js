/*
 * Accordion Block
 * Adapted from the AEM Block Collection:
 * https://www.aem.live/developer/block-collection/accordion
 *
 * Each authored row has two cells: the question (label) and the answer (body).
 * Rows are turned into native <details>/<summary> elements, so the block works
 * with the keyboard and without any extra script.
 */
import { moveInstrumentation } from '../../scripts/scripts.js';

export default function decorate(block) {
  [...block.children].forEach((row) => {
    // decorate accordion item label
    const label = row.children[0];
    const summary = document.createElement('summary');
    summary.className = 'accordion-item-label';
    summary.append(...label.childNodes);
    // decorate accordion item body
    const body = row.children[1];
    body.className = 'accordion-item-body';
    // decorate accordion item, keeping the Universal Editor attributes of the row
    const details = document.createElement('details');
    details.className = 'accordion-item';
    moveInstrumentation(row, details);
    details.append(summary, body);
    row.replaceWith(details);
  });
}
