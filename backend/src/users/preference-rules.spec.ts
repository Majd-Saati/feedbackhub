import { Language } from '../settings/setting-definitions';
import { resolvePreferences } from './preference-rules';
import type { PreferenceDefaults, StoredPreferences } from './preference-rules';

const defaults: PreferenceDefaults = {
  theme: 'SYSTEM',
  language: Language.English,
  defaultSort: 'NEWEST',
  notifyOnComment: true,
  notifyOnVote: true,
  notifyOnStatusChange: true,
  notifyOnAccountDeletion: true,
};

const nothingChosen: StoredPreferences = {
  theme: null,
  language: null,
  defaultSort: null,
  defaultCategoryId: null,
  defaultStatusId: null,
  notifyOnComment: null,
  notifyOnVote: null,
  notifyOnStatusChange: null,
  notifyOnAccountDeletion: null,
  mainColor: null,
  secondaryColor: null,
};

describe('resolvePreferences', () => {
  it.each([null, nothingChosen])(
    'follows the application when nothing is chosen (%#)',
    (stored) => {
      expect(resolvePreferences(stored, defaults)).toEqual({
        ...defaults,
        defaultCategoryId: null,
        defaultStatusId: null,
        mainColor: null,
        secondaryColor: null,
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
      language: Language.English,
      notifyOnComment: false,
      customized: ['theme', 'notifyOnComment'],
    });
  });

  it('keeps a choice that equals the default as a choice', () => {
    const stored = { ...nothingChosen, language: Language.English };
    const newDefaults = { ...defaults, language: Language.Arabic };
    expect(resolvePreferences(stored, newDefaults)).toMatchObject({
      language: Language.English,
      customized: ['language'],
    });
  });
});
