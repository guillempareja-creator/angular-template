import { firstValueFrom } from 'rxjs';

import {
  BundledTranslateLoader,
  translationsOf,
} from './bundled-translate.loader';

describe('BundledTranslateLoader', () => {
  const loader = new BundledTranslateLoader();

  it('loads the translations of a language from the bundle', async () => {
    const translations = await firstValueFrom(loader.getTranslation('es'));

    expect(translations).toHaveProperty(['app', 'name']);
  });

  it('fails for a language without translations file', async () => {
    await expect(firstValueFrom(loader.getTranslation('xx'))).rejects.toThrow();
  });
});

describe('translationsOf', () => {
  it('returns the object exported by a JSON module', () => {
    const translations = { app: { name: 'App' } };

    expect(translationsOf({ default: translations })).toBe(translations);
  });

  it.each([null, 'text', { default: [] }, { default: 'text' }, {}])(
    'rejects %j, which is not a translations object',
    (module) => {
      expect(() => translationsOf(module)).toThrow(TypeError);
    },
  );
});
