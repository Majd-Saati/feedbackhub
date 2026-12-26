import { resolvePreferences } from './preference-rules';
import type { PreferenceDefaults, StoredPreferences } from './preference-rules';

const defaults: PreferenceDefaults = {
  theme: 'SYSTEM',
  language: 'en',
  defaultSort: 'NEWEST',
  notifyOnComment: true,
};

const nothingChosen: StoredPreferences = {
  theme: null,
  language: null,
  defaultSort: null,
  defaultCategoryId: null,
  defaultStatusId: null,
  notifyOnComment: null,
};

describe('resolvePreferences', () => {
  it.each([null, nothingChosen])(
    'follows the application when nothing is chosen (%#)',
    (stored) => {
      expect(resolvePreferences(stored, defaults)).toEqual({
        ...defaults,
        defaultCategoryId: null,
        defaultStatusId: null,
        customized: [],
      });
    },
  );

  it('prefers the choices of the user, including "off"', () => {
    const stored = {
      ...nothingChosen,
      theme: 'DARK' as const,
      notifyOnComment: false,
    };
    expect(resolvePreferences(stored, defaults)).toMatchObject({
      theme: 'DARK',
      language: 'en',
      notifyOnComment: false,
      customized: ['theme', 'notifyOnComment'],
    });
  });

  it('keeps a choice that equals the default as a choice', () => {
    const stored = { ...nothingChosen, language: 'en' };
    const newDefaults = { ...defaults, language: 'ar' };
    expect(resolvePreferences(stored, newDefaults)).toMatchObject({
      language: 'en',
      customized: ['language'],
    });
  });
});
