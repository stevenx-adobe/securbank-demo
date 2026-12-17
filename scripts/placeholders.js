import { toCamelCase } from './aem.js';

// Loaded once per page and shared by every block that asks for it.
let placeholders;

/**
 * Loads the site's placeholder texts.
 *
 * The texts are maintained by authors in the "Placeholders" spreadsheet in
 * AEM Sites and published as /placeholders.json. Keys are converted to camel
 * case, so the row "view-details" is read as placeholders.viewDetails.
 *
 * Never rejects: when the sheet is missing or cannot be read (for example
 * inside Universal Editor, where the page is served by AEM Author), an empty
 * object is returned and callers fall back to their built-in texts.
 * @returns {Promise<Record<string, string>>} Placeholder texts by key
 */
export default function fetchPlaceholders() {
  if (!placeholders) {
    placeholders = fetch('/placeholders.json')
      .then((response) => (response.ok ? response.json() : {}))
      .then((json) => {
        const result = {};
        const rows = Array.isArray(json.data) ? json.data : [];
        rows.forEach((row) => {
          if (typeof row.Key === 'string' && row.Key && typeof row.Text === 'string') {
            result[toCamelCase(row.Key)] = row.Text;
          }
        });
        return result;
      })
      .catch(() => ({}));
  }
  return placeholders;
}
