import type { UserPreferences } from '../generated/prisma/client';
import type { SettingValue } from '../settings/setting-definitions';

/** Preferences that have an application-wide default. */
export interface PreferenceDefaults {
  theme: SettingValue<'preferences.theme'>;
  language: string;
  defaultSort: SettingValue<'preferences.defaultSort'>;
  notifyOnComment: boolean;
}

export type StoredPreferences = Omit<UserPreferences, 'userId' | 'updatedAt'>;

export const inheritablePreferences = [
  'theme',
  'language',
  'defaultSort',
  'notifyOnComment',
] as const satisfies (keyof PreferenceDefaults)[];

export type InheritablePreference = (typeof inheritablePreferences)[number];

export interface EffectivePreferences extends PreferenceDefaults {
  defaultCategoryId: string | null;
  defaultStatusId: string | null;
  customized: InheritablePreference[];
}

/** The user's own choice wins. An empty value follows the application. */
export function resolvePreferences(
  stored: StoredPreferences | null,
  defaults: PreferenceDefaults,
): EffectivePreferences {
  return {
    theme: stored?.theme ?? defaults.theme,
    language: stored?.language ?? defaults.language,
    defaultSort: stored?.defaultSort ?? defaults.defaultSort,
    notifyOnComment: stored?.notifyOnComment ?? defaults.notifyOnComment,
    defaultCategoryId: stored?.defaultCategoryId ?? null,
    defaultStatusId: stored?.defaultStatusId ?? null,
    customized: inheritablePreferences.filter(
      (name) => (stored?.[name] ?? null) !== null,
    ),
  };
}
