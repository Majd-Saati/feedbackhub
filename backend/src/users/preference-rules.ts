import type { UserPreferences } from '../generated/prisma/client';
import { Language } from '../settings/setting-definitions';
import type { SettingValue } from '../settings/setting-definitions';

/** The emails that a user can switch off. */
export const emailPreferences = [
  'notifyOnComment',
  'notifyOnVote',
  'notifyOnStatusChange',
  'notifyOnAccountDeletion',
] as const;

export type EmailPreference = (typeof emailPreferences)[number];

/** Preferences that have an application-wide default. */
export interface PreferenceDefaults extends Record<EmailPreference, boolean> {
  theme: SettingValue<'preferences.theme'>;
  language: Language;
  defaultSort: SettingValue<'preferences.defaultSort'>;
}

export type StoredPreferences = Omit<UserPreferences, 'userId' | 'updatedAt'>;

export const inheritablePreferences = [
  'theme',
  'language',
  'defaultSort',
  ...emailPreferences,
] as const satisfies (keyof PreferenceDefaults)[];

export type InheritablePreference = (typeof inheritablePreferences)[number];

export interface EffectivePreferences extends PreferenceDefaults {
  defaultCategoryId: string | null;
  defaultStatusId: string | null;
  /** Null means the default color of the web app. */
  mainColor: string | null;
  secondaryColor: string | null;
  customized: InheritablePreference[];
}

/** The database stores a language as text, so the type must be checked. */
const isLanguage = (value: unknown): value is Language =>
  Object.values<unknown>(Language).includes(value);

/** The user's own choice wins. An empty value follows the application. */
export function resolvePreferences(
  stored: StoredPreferences | null,
  defaults: PreferenceDefaults,
): EffectivePreferences {
  return {
    theme: stored?.theme ?? defaults.theme,
    language: isLanguage(stored?.language)
      ? stored.language
      : defaults.language,
    defaultSort: stored?.defaultSort ?? defaults.defaultSort,
    notifyOnComment: stored?.notifyOnComment ?? defaults.notifyOnComment,
    notifyOnVote: stored?.notifyOnVote ?? defaults.notifyOnVote,
    notifyOnStatusChange:
      stored?.notifyOnStatusChange ?? defaults.notifyOnStatusChange,
    notifyOnAccountDeletion:
      stored?.notifyOnAccountDeletion ?? defaults.notifyOnAccountDeletion,
    defaultCategoryId: stored?.defaultCategoryId ?? null,
    defaultStatusId: stored?.defaultStatusId ?? null,
    mainColor: stored?.mainColor ?? null,
    secondaryColor: stored?.secondaryColor ?? null,
    customized: inheritablePreferences.filter(
      (name) => (stored?.[name] ?? null) !== null,
    ),
  };
}
