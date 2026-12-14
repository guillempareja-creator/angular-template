import { TranslateLoader, type TranslationObject } from '@ngx-translate/core';
import { defer, type Observable } from 'rxjs';

function isTranslationObject(value: unknown): value is TranslationObject {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

/** The translations of an imported JSON module; fails if it is not an object. */
export function translationsOf(module: unknown): TranslationObject {
  const translations = isTranslationObject(module)
    ? module['default']
    : undefined;
  if (!isTranslationObject(translations)) {
    throw new TypeError('A translations file must contain a JSON object.');
  }

  return translations;
}

/**
 * Loads the translations of a language (src/assets/i18n/{lang}.json) as a
 * lazy chunk of the build. Its file name carries a content hash, so after a
 * deploy the browser never shows stale texts from its cache.
 */
export class BundledTranslateLoader extends TranslateLoader {
  public override getTranslation(lang: string): Observable<TranslationObject> {
    // `async`: an unknown language throws at once; it must reach the subscriber as an error
    return defer(async () =>
      translationsOf(await import(`../../../assets/i18n/${lang}.json`)),
    );
  }
}
