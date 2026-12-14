import es from '../../src/assets/i18n/es.json' with { type: 'json' };

/**
 * Texts of the app as the user sees them (src/assets/i18n/es.json), typed:
 * Page Objects and specs read them from here instead of copying them, so a
 * changed text keeps the e2e green and a removed key breaks the typecheck.
 */
export const TEXTS = es;

/** Replaces the `{{param}}` placeholders of a text, like ngx-translate. */
export function interpolate(
  text: string,
  params: Record<string, string>,
): string {
  return text.replace(
    /\{\{\s*(\w+)\s*\}\}/g,
    (placeholder, name: string) => params[name] ?? placeholder,
  );
}
