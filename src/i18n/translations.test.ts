import vi from '../locales/vi.json';
import en from '../locales/en.json';

type Messages = Record<string, Record<string, string>>;

function getKeys(messages: Messages, locale: string) {
  const keys: Record<string, string[]> = {};
  for (const [section, entries] of Object.entries(messages)) {
    for (const [key, message] of Object.entries(entries)) {
      expect(message.trim(), `${locale}: ${section}.${key}`).not.toBe('');
      const base = key.replace(/_(one|other)$/, '');
      const variables = message.match(/\{\{\w+\}\}/g)?.sort() ?? [];
      if (key !== base) {
        for (const category of new Intl.PluralRules(locale).resolvedOptions().pluralCategories) {
          const variant = entries[`${base}_${category}`];
          expect(variant, `${locale}: ${section}.${base}_${category}`).toBeTruthy();
          expect(variant.match(/\{\{\w+\}\}/g)?.sort() ?? []).toEqual(variables);
        }
      }
      keys[`${section}.${base}`] = variables;
    }
  }
  return keys;
}

it('matches UI keys, interpolation and locale-specific plurals without relying on fallback', () => {
  expect(getKeys(en, 'en')).toEqual(getKeys(vi, 'vi'));
});
