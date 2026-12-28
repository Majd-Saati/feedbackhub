import { RequestSort, Theme } from '../generated/prisma/enums';

export enum RegistrationPolicy {
  Open = 'OPEN',
  InviteOnly = 'INVITE_ONLY',
  RestrictedDomains = 'RESTRICTED_DOMAINS',
}

export enum Language {
  English = 'en',
  Arabic = 'ar',
}

export const MAX_DAILY_SUBMISSIONS = 100;

interface SettingDefinition<T> {
  defaultValue: T;
  isValid: (value: unknown) => value is T;
}

function oneOf<T extends string>(
  options: Record<string, T>,
  defaultValue: T,
): SettingDefinition<T> {
  const allowed = Object.values<unknown>(options);
  return {
    defaultValue,
    isValid: (value): value is T => allowed.includes(value),
  };
}

function toggle(defaultValue: boolean): SettingDefinition<boolean> {
  return {
    defaultValue,
    isValid: (value): value is boolean => typeof value === 'boolean',
  };
}

function wholeNumber(
  min: number,
  max: number,
  defaultValue: number,
): SettingDefinition<number> {
  return {
    defaultValue,
    isValid: (value): value is number =>
      Number.isInteger(value) && Number(value) >= min && Number(value) <= max,
  };
}

function textList(defaultValue: string[]): SettingDefinition<string[]> {
  return {
    defaultValue,
    isValid: (value): value is string[] =>
      Array.isArray(value) && value.every((item) => typeof item === 'string'),
  };
}

/** Every application setting, with the value used until an admin changes it. */
export const settingDefinitions = {
  'registration.policy': oneOf<RegistrationPolicy>(
    RegistrationPolicy,
    RegistrationPolicy.Open,
  ),
  'registration.allowedDomains': textList([]),
  'comments.requireApproval': toggle(false),
  'submissions.dailyLimit': wholeNumber(1, MAX_DAILY_SUBMISSIONS, 5),
  'features.voting': toggle(true),
  // Used for people who have not chosen their own value.
  'preferences.theme': oneOf<Theme>(Theme, Theme.SYSTEM),
  'preferences.language': oneOf<Language>(Language, Language.English),
  'preferences.defaultSort': oneOf<RequestSort>(
    RequestSort,
    RequestSort.NEWEST,
  ),
  'preferences.notifyOnComment': toggle(true),
  'preferences.notifyOnVote': toggle(true),
  'preferences.notifyOnStatusChange': toggle(true),
  'preferences.notifyOnAccountDeletion': toggle(true),
};

type Definitions = typeof settingDefinitions;
export type SettingKey = keyof Definitions;
export const settingKeys = Object.keys(settingDefinitions) as SettingKey[];
export type SettingValue<K extends SettingKey> = Definitions[K]['defaultValue'];
export type SettingValues<K extends SettingKey> = {
  [Key in K]: SettingValue<Key>;
};
