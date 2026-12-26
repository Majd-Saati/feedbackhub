export enum RegistrationPolicy {
  Open = 'OPEN',
  InviteOnly = 'INVITE_ONLY',
  RestrictedDomains = 'RESTRICTED_DOMAINS',
}

interface SettingDefinition<T> {
  defaultValue: T;
  isValid: (value: unknown) => value is T;
}

function define<T>(definition: SettingDefinition<T>) {
  return definition;
}

/** Every application setting, with the value used until an admin changes it. */
export const settingDefinitions = {
  'registration.policy': define<RegistrationPolicy>({
    defaultValue: RegistrationPolicy.Open,
    isValid: (value): value is RegistrationPolicy =>
      Object.values<unknown>(RegistrationPolicy).includes(value),
  }),
  'registration.allowedDomains': define<string[]>({
    defaultValue: [],
    isValid: (value): value is string[] =>
      Array.isArray(value) && value.every((item) => typeof item === 'string'),
  }),
};

type Definitions = typeof settingDefinitions;
export type SettingKey = keyof Definitions;
export type SettingValue<K extends SettingKey> = Definitions[K]['defaultValue'];
