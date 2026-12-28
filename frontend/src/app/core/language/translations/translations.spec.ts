import { ar } from './ar';
import { en } from './en';

type Texts = Map<string, string>;

function flatten(texts: object, prefix = '', all: Texts = new Map()): Texts {
  for (const [key, value] of Object.entries(texts)) {
    if (typeof value === 'string') all.set(prefix + key, value);
    else flatten(value as object, `${prefix}${key}.`, all);
  }
  return all;
}

/** The compiler already checks that no key is missing. This checks what it cannot see. */
describe('translations', () => {
  const english = flatten(en);
  const arabic = flatten(ar);
  const placeholders = (text: string) => [...text.matchAll(/{{(\w+)}}/g)].map(([, name]) => name);

  it('has every Arabic plural form', () => {
    const plurals = [...english.keys()].filter((key) => key.endsWith('_other'));
    expect(plurals.length).toBeGreaterThan(0);
    const forms = new Intl.PluralRules('ar').resolvedOptions().pluralCategories;
    const missing = plurals.flatMap((key) =>
      forms.map((form) => key.replace(/other$/, form)).filter((form) => !arabic.has(form)),
    );
    expect(missing).toEqual([]);
  });

  it('uses the same values in both languages', () => {
    for (const [key, text] of english) {
      // "One" and "two" are words in Arabic.
      if (/_(one|other)$/.test(key)) continue;
      expect([key, placeholders(arabic.get(key)!).sort()]).toEqual([
        key,
        placeholders(text).sort(),
      ]);
    }
  });
});
